
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Button, Card, Input, Badge } from '../components/UI';
import { Save, Download, Database, Settings as SettingsIcon } from 'lucide-react';

export default function Settings() {
  const { settings, updateSettings, logs, user, t } = useApp();
  const [activeTab, setActiveTab] = useState<'general' | 'database'>('general');

  const handleExportLogs = (format: 'csv' | 'json') => {
    let content = '';
    let type = '';
    
    if (format === 'json') {
      content = JSON.stringify(logs, null, 2);
      type = 'application/json';
    } else {
      content = "ID,Timestamp,Tool,Status,Latency\n" + logs.map(l => `${l.id},${new Date(l.timestamp).toISOString()},${l.tool},${l.status},${l.latencyMs}`).join('\n');
      type = 'text/csv';
    }

    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs.${format}`;
    a.click();
  };

  const handleCloudConfigChange = (key: string, value: string) => {
    // This is now disabled in UI but kept for logic consistency
    updateSettings({
        cloudConfig: {
            ...settings.cloudConfig,
            [key]: value
        }
    });
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Tabs */}
      <div className="flex gap-4 border-b border-slate-200 dark:border-slate-800">
         <button 
           onClick={() => setActiveTab('general')}
           className={`pb-3 px-2 flex items-center gap-2 font-medium transition-colors border-b-2 ${activeTab === 'general' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
         >
           <SettingsIcon size={18} /> {t('genSettings')}
         </button>
         <button 
           onClick={() => setActiveTab('database')}
           className={`pb-3 px-2 flex items-center gap-2 font-medium transition-colors border-b-2 ${activeTab === 'database' ? 'border-primary-500 text-primary-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
         >
           <Database size={18} /> {t('dbSettings')}
         </button>
      </div>

      {activeTab === 'general' && (
        <>
            <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4 dark:text-white">{t('genSettings')}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="text-sm font-medium text-slate-500 mb-1 block">{t('languageLabel')}</label>
                    <select 
                    value={settings.language} 
                    onChange={(e:any) => updateSettings({language: e.target.value})}
                    className="w-full px-3 py-2 border rounded-lg dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    >
                    <option value="en">English</option>
                    <option value="tr">Türkçe</option>
                    </select>
                </div>
                <div>
                    <label className="text-sm font-medium text-slate-500 mb-1 block">{t('accountLabel')}</label>
                    <Input value={user?.email} disabled className="opacity-60" />
                </div>
                </div>
            </Card>

            <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold dark:text-white">{t('webhookTitle')}</h3>
                <div className="flex items-center gap-2">
                    <span className="text-sm text-slate-500">{settings.webhookEnabled ? t('enabled') : t('disabled')}</span>
                    <button 
                    onClick={() => updateSettings({webhookEnabled: !settings.webhookEnabled})}
                    className={`w-10 h-6 rounded-full p-1 transition-colors ${settings.webhookEnabled ? 'bg-primary-600' : 'bg-slate-300 dark:bg-slate-700'}`}
                    >
                    <div className={`w-4 h-4 rounded-full bg-white transition-transform ${settings.webhookEnabled ? 'translate-x-4' : ''}`}></div>
                    </button>
                </div>
                </div>
                <div className="space-y-4">
                <Input 
                    label={t('targetUrl')}
                    placeholder="https://hooks.zapier.com/..." 
                    value={settings.webhookUrl} 
                    onChange={(e: any) => updateSettings({webhookUrl: e.target.value})}
                />
                <p className="text-xs text-slate-500">Events triggered: FILE_CREATED, GENERATION_COMPLETE</p>
                <Button icon={Save} onClick={() => alert("Settings Saved")}>{t('saveConfig')}</Button>
                </div>
            </Card>

            <Card className="p-6">
                <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold dark:text-white">{t('sysLogs')}</h3>
                <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={() => handleExportLogs('csv')}>CSV</Button>
                    <Button variant="secondary" size="sm" onClick={() => handleExportLogs('json')}>JSON</Button>
                </div>
                </div>
                
                <div className="overflow-x-auto">
                <table className="w-full text-sm text-left dark:text-slate-300">
                    <thead className="text-xs text-slate-500 uppercase bg-slate-50 dark:bg-slate-800">
                    <tr>
                        <th className="px-4 py-2">Time</th>
                        <th className="px-4 py-2">Tool</th>
                        <th className="px-4 py-2">Status</th>
                        <th className="px-4 py-2">Latency</th>
                    </tr>
                    </thead>
                    <tbody>
                    {logs.slice(0, 10).map(log => (
                        <tr key={log.id} className="border-b dark:border-slate-800">
                        <td className="px-4 py-2">{new Date(log.timestamp).toLocaleTimeString()}</td>
                        <td className="px-4 py-2">{log.tool}</td>
                        <td className="px-4 py-2"><Badge type={log.status}>{log.status}</Badge></td>
                        <td className="px-4 py-2">{log.latencyMs}ms</td>
                        </tr>
                    ))}
                    {logs.length === 0 && (
                        <tr>
                        <td colSpan={4} className="text-center py-4 text-slate-500">{t('noActivity')}</td>
                        </tr>
                    )}
                    </tbody>
                </table>
                </div>
            </Card>
        </>
      )}

      {activeTab === 'database' && (
         <div className="space-y-6 animate-in fade-in">
             <Card className="p-6 border-l-4 border-primary-500">
                <h3 className="text-lg font-semibold mb-2 dark:text-white">{t('dbSettings')}</h3>
                <p className="text-sm text-slate-500 mb-6">{t('dbDesc')}</p>
                <div className="bg-yellow-50 text-yellow-800 p-3 rounded text-sm mb-6 border border-yellow-200">
                    Bu ayarlar sistem yöneticisi tarafından yönetilmektedir (config.ts). Değişiklik yapamazsınız.
                </div>

                <div className="space-y-8 opacity-75 pointer-events-none grayscale-[0.5]">
                   {/* Baserow Section */}
                   <div className="space-y-4">
                      <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">{t('baserowConfig')}</h4>
                      <Input 
                        label={t('baserowUrlLabel')}
                        value={settings.cloudConfig.baserowUrl} 
                        onChange={() => {}}
                      />
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <Input 
                           label={t('baserowTokenLabel')}
                           type="password" 
                           value={settings.cloudConfig.baserowToken} 
                           onChange={() => {}}
                         />
                         <Input 
                           label={t('tableIdLabel')}
                           value={settings.cloudConfig.baserowTableId} 
                           onChange={() => {}}
                         />
                      </div>
                   </div>

                   {/* MinIO Section */}
                   <div className="space-y-4">
                      <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800 pb-2">{t('minioConfig')}</h4>
                      <Input 
                        label={t('endpointLabel')}
                        value={settings.cloudConfig.minioEndpoint} 
                        onChange={() => {}}
                      />
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <Input 
                           label={t('accessKeyLabel')}
                           value={settings.cloudConfig.minioAccessKey} 
                           onChange={() => {}}
                         />
                         <Input 
                           label={t('secretKeyLabel')}
                           type="password" 
                           value={settings.cloudConfig.minioSecretKey} 
                           onChange={() => {}}
                         />
                      </div>
                      <Input 
                        label={t('bucketLabel')}
                        value={settings.cloudConfig.minioBucket} 
                        onChange={() => {}}
                      />
                   </div>
                </div>
             </Card>
         </div>
      )}
    </div>
  );
}
