
import { GoogleGenAI, Type, Content } from "@google/genai";

export class GeminiService {
  private client: GoogleGenAI;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    // Prioritize the explicitly passed apiKey (Developer Login / Manual Entry)
    // Fallback to process.env.API_KEY for managed environments (AI Studio / Auto-Detected Project)
    // Note: When using window.aistudio.openSelectKey(), the selected key is often injected into process.env.API_KEY
    // dynamically or handled by the internal proxy if running in IDX.
    const keyToUse = apiKey || process.env.API_KEY;
    
    if (!keyToUse) {
      console.warn("GeminiService: No API Key provided. Waiting for Key Selection or Manual Entry.");
    } else {
      console.log("GeminiService: Initialized with API Key");
    }

    this.client = new GoogleGenAI({ apiKey: keyToUse });
  }

  private ensureApiKey() {
    if (!this.apiKey && !process.env.API_KEY) {
      // One last check: if we are in an AI Studio environment, key might be pending injection
      throw new Error("API Key is missing. Please log in with a Developer Key or use the Google Sign-In option.");
    }
  }

  // Helper to handle both Data URIs (Base64) and Remote URLs (from Library)
  private async processImageInput(input: string): Promise<{ mimeType: string; data: string }> {
    if (!input) throw new Error("Input image is empty");

    // Case 1: Already Base64 Data URI
    if (input.startsWith('data:')) {
      const parts = input.split(',');
      // Extract mime type (e.g. "image/png")
      const mimePart = parts[0].split(':')[1].split(';')[0];
      const data = parts[1];
      return { mimeType: mimePart, data };
    } 
    
    // Case 2: Remote URL (MinIO/S3 or other)
    try {
        // Handle protocol-relative URLs (common in some storage setups)
        let fetchUrl = input;
        if (input.startsWith('//')) {
            fetchUrl = 'https:' + input;
        }

        console.log("Fetching image from URL for processing:", fetchUrl);
        const response = await fetch(fetchUrl);
        if (!response.ok) throw new Error(`Failed to fetch image from URL: ${response.statusText}`);
        const blob = await response.blob();
        
        // Infer MimeType if generic or missing
        let mimeType = blob.type;
        if (!mimeType || mimeType === 'application/octet-stream') {
             if (input.endsWith('.png')) mimeType = 'image/png';
             else if (input.endsWith('.jpg') || input.endsWith('.jpeg')) mimeType = 'image/jpeg';
             else if (input.endsWith('.webp')) mimeType = 'image/webp';
             else mimeType = 'image/png'; // Default
        }

        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64data = reader.result as string;
                // Safety check for read errors
                if (!base64data || !base64data.includes(',')) {
                    reject(new Error("Failed to read blob as Data URL"));
                    return;
                }
                const parts = base64data.split(',');
                const data = parts[1];
                resolve({ mimeType, data });
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    } catch (e: any) {
        throw new Error(`Failed to process image input: ${e.message}`);
    }
  }

  async generateImage(prompt: string, imageSize: string = '1K', aspectRatio: string = '1:1'): Promise<string> {
    this.ensureApiKey();
    // Re-instantiate to catch any dynamic key updates from the environment
    const effectiveKey = this.apiKey || process.env.API_KEY;
    const client = new GoogleGenAI({ apiKey: effectiveKey });

    try {
        console.log("Attempting generation with gemini-3-pro-image-preview...");
        // 1. Try High Quality Model (Nano Banana Pro)
        const response = await client.models.generateContent({
          model: 'gemini-3-pro-image-preview',
          contents: {
            parts: [{ text: prompt }]
          },
          config: {
            imageConfig: {
              aspectRatio: aspectRatio as any,
              imageSize: imageSize as any 
            }
          }
        });

        return this.extractImageFromResponse(response);

    } catch (error: any) {
        console.warn("Gemini 3 Pro failed. Falling back to Flash...", error.message);

        // 2. Fallback to Flash Image (Standard)
        // Note: Flash does not support 'imageSize' in config, but supports aspectRatio.
        try {
            const fallbackResponse = await client.models.generateContent({
                model: 'gemini-2.5-flash-image', // Nano Banana
                contents: {
                   parts: [{ text: prompt }]
                },
                config: {
                   imageConfig: {
                       aspectRatio: aspectRatio as any
                   }
                }
            });
            return this.extractImageFromResponse(fallbackResponse);
        } catch (fallbackError: any) {
             throw new Error(`Generation failed: ${fallbackError.message}`);
        }
    }
  }

  async editImage(imageInput: string, prompt: string, imageSize: string = '1K', aspectRatio: string = '1:1'): Promise<string> {
    this.ensureApiKey();
    const effectiveKey = this.apiKey || process.env.API_KEY;
    const client = new GoogleGenAI({ apiKey: effectiveKey });

    // Process input (convert URL to Base64 if needed)
    const { mimeType, data } = await this.processImageInput(imageInput);

    try {
        console.log("Attempting edit with gemini-3-pro-image-preview...");
        const response = await client.models.generateContent({
          model: 'gemini-3-pro-image-preview',
          contents: {
            parts: [
              { inlineData: { mimeType, data } },
              { text: prompt }
            ]
          },
          config: {
            imageConfig: {
              aspectRatio: aspectRatio as any,
              imageSize: imageSize as any
            }
          }
        });

        return this.extractImageFromResponse(response);

    } catch (error: any) {
        console.warn("Gemini 3 Pro Edit failed. Falling back to Flash...", error.message);

        try {
            const fallbackResponse = await client.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: {
                    parts: [
                        { inlineData: { mimeType, data } },
                        { text: prompt }
                    ]
                },
                config: {
                    imageConfig: {
                        aspectRatio: aspectRatio as any
                    }
                }
            });
            return this.extractImageFromResponse(fallbackResponse);
        } catch (fallbackError: any) {
            throw new Error(`Edit failed: ${fallbackError.message}`);
        }
    }
  }

  private extractImageFromResponse(response: any): string {
    const candidates = response.candidates;
    if (candidates && candidates[0].content.parts) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
           return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        }
      }
    }
    throw new Error("No image data returned from API.");
  }

  async generateVideo(
    prompt: string, 
    duration: number, 
    aspectRatio: string, 
    resolution: string = '720p',
    firstFrame?: string,
    lastFrame?: string
  ): Promise<string> {
    const effectiveKey = this.apiKey || process.env.API_KEY;
    
    if (!effectiveKey) {
       throw new Error("Video generation requires a valid API Key.");
    }

    const client = new GoogleGenAI({ apiKey: effectiveKey });
    
    // --- ADVANCED PROMPT ENGINEERING FOR VEO ---
    let finalPrompt = "";

    if (firstFrame && lastFrame) {
        // SCENARIO 1: Interpolation (Start -> End)
        // Focus on strict time convergence and linear interpolation.
        // The prompt instructs the model to act as a morphing bridge.
        finalPrompt = `
        VIDEO GENERATION TASK: INTERPOLATION.
        
        Input A: Starting Frame.
        Input B: Ending Frame.
        Duration: ${duration} seconds.
        Context: ${prompt || "Seamless transition"}.

        STRICT REQUIREMENTS:
        1. Start the video showing Input A exactly.
        2. Progressively and linearly transform the scene.
        3. Arrive at Input B exactly at the final second.
        4. FREEZE visually at the final frame.
        5. DO NOT produce any content *after* the target image is reached.
        6. NO overshooting, NO looping, NO new scenes.
        
        The motion must be constant speed. The video is a bridge between two states.
        `;
    } else if (firstFrame) {
        // SCENARIO 2: Image-to-Video (Start -> AI Dream)
        finalPrompt = `
        Animate this starting image based on the following description: "${prompt}".
        
        Duration: ${duration} seconds.
        Style: Cinematic, realistic motion, high resolution.
        Keep the visual style consistent with the first frame.
        `;
    } else {
        // SCENARIO 3: Text-to-Video
        finalPrompt = `${prompt}. Cinematic, high quality, 8k resolution. Length: ${duration} seconds.`;
    }

    const requestConfig: any = {
        numberOfVideos: 1,
        resolution: resolution as any,
        aspectRatio: aspectRatio as any || '16:9',
    };

    if (lastFrame) {
      const { mimeType, data } = await this.processImageInput(lastFrame);
      requestConfig.lastFrame = {
        imageBytes: data, // Use imageBytes for SDK compatibility
        mimeType: mimeType
      };
    }

    // Switch model based on features used
    // Use 'veo-3.1-generate-preview' (Standard) if lastFrame is present for better control
    // Otherwise use 'veo-3.1-fast-generate-preview' for speed
    const modelName = lastFrame ? 'veo-3.1-generate-preview' : 'veo-3.1-fast-generate-preview';

    const payload: any = {
      model: modelName,
      prompt: finalPrompt,
      config: requestConfig
    };

    if (firstFrame) {
      const { mimeType, data } = await this.processImageInput(firstFrame);
      payload.image = {
        imageBytes: data, // Use imageBytes for SDK compatibility
        mimeType: mimeType
      };
    }

    console.log(`Generating video with model: ${modelName}`);
    let operation = await client.models.generateVideos(payload);

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await client.operations.getVideosOperation({ operation });
    }

    if (operation.error) {
        throw new Error(String(operation.error.message));
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("Video generation failed to provide a URI");
    
    return videoUri; 
  }

  async chat(history: Content[], message: string): Promise<{ text: string, attachmentUrl?: string, attachmentType?: 'image' | 'video' }> {
    this.ensureApiKey();
    const effectiveKey = this.apiKey || process.env.API_KEY;
    const client = new GoogleGenAI({ apiKey: effectiveKey });
    
    const chatSession = client.chats.create({
      model: 'gemini-2.5-flash',
      history: history,
      config: {
        systemInstruction: `You are Nebula AI Assistant. 
        If the user asks to generate an image (e.g., "draw a cat", "generate image of..."), 
        you MUST output a special command at the end of your response: [GENERATE: <prompt>].
        Example: "Sure, here is a cat." [GENERATE: A fluffy cat]`
      }
    });

    const result = await chatSession.sendMessage({ message });
    let text = result.text || "";
    let attachmentUrl: string | undefined;
    let attachmentType: 'image' | 'video' | undefined;

    // Intent Detection for Image Generation
    const genMatch = text.match(/\[GENERATE:\s*(.*?)\]/i);
    if (genMatch) {
        const prompt = genMatch[1];
        // Clean the command from the visible text
        text = text.replace(genMatch[0], '').trim();
        if (!text) text = `Creating image for: "${prompt}"...`;

        try {
            console.log(`Intent detected: Generating image for "${prompt}"`);
            attachmentUrl = await this.generateImage(prompt);
            attachmentType = 'image';
        } catch (e: any) {
            text += `\n\n(I tried to generate an image, but encountered an error: ${e.message})`;
        }
    }

    return { text, attachmentUrl, attachmentType };
  }

  // --- SMART PROMPT ENHANCER ---
  async enhancePrompt(shortPrompt: string): Promise<string> {
    this.ensureApiKey();
    const effectiveKey = this.apiKey || process.env.API_KEY;
    const client = new GoogleGenAI({ apiKey: effectiveKey });

    const systemInstruction = `You are a professional prompt engineer for advanced AI image and video generation models. 
    Your task is to take a short, simple user description and rewrite it into a highly detailed, professional prompt.
    Include details about lighting, camera angle, texture, artistic style, resolution (8k, 4k), and atmosphere.
    Keep the output strictly to the prompt itself. Do not add conversational text.`;

    const response = await client.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [{ text: `Rewrite this prompt: "${shortPrompt}"` }] },
        config: { systemInstruction }
    });

    return response.text?.trim() || shortPrompt;
  }
}
