/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { FunctionCall, useSettings, useUI, useTools, Template } from '@/lib/state';
import { DEFAULT_LIVE_API_MODEL, AVAILABLE_VOICES } from '@/lib/constants';
import { useLiveAPIContext } from '@/contexts/LiveAPIContext';
import { useState } from 'react';
import ToolEditorModal from './ToolEditorModal';

const AVAILABLE_MODELS = [
  DEFAULT_LIVE_API_MODEL
];

const examplePrompts: Record<Template, string[]> = {
  'customer-support': [
    "I'd like to return an item.",
    "What's the status of my order?",
    'Can I speak to a representative?',
  ],
  'personal-assistant': [
    'Create a calendar event for a meeting tomorrow at 10am.',
    'Send an email to jane@example.com.',
    'Set a reminder to buy milk.',
  ],
  'navigation-system': [
    'Find a route to the nearest coffee shop.',
    'Are there any parks nearby?',
    "What's the traffic like on the way to the airport?",
  ],
};


export default function Sidebar() {
  const { isSidebarOpen, toggleSidebar } = useUI();
  const { systemPrompt, model, voice, setSystemPrompt, setModel, setVoice } =
    useSettings();
  const { tools, template, setTemplate, toggleTool, addTool, removeTool, updateTool } = useTools();
  const { connected } = useLiveAPIContext();

  const [editingTool, setEditingTool] = useState<FunctionCall | null>(null);

  const handleSaveTool = (updatedTool: FunctionCall) => {
    if (editingTool) {
      updateTool(editingTool.name, updatedTool);
    }
    setEditingTool(null);
  };

  const prompts = examplePrompts[template];

  if (!isSidebarOpen) {
    return null;
  }
  
  const handleContentClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <>
      <div className="settings-modal-overlay" onClick={toggleSidebar}>
        <div className="settings-modal-content" onClick={handleContentClick}>
          <div className="settings-modal-header">
            <h3>Settings</h3>
            <button onClick={toggleSidebar} className="close-button">
              <span className="icon">close</span>
            </button>
          </div>
          <div className="settings-modal-body">
            <div className="sidebar-section">
              <fieldset disabled={connected}>
                <label>
                  Template
                  <select value={template} onChange={(e) => setTemplate(e.target.value as Template)}>
                    <option value="customer-support">Customer Support</option>
                    <option value="personal-assistant">Personal Assistant</option>
                    <option value="navigation-system">Navigation System</option>
                  </select>
                </label>
              </fieldset>
            </div>
            <div className="sidebar-section">
              <fieldset disabled={connected}>
                <label>
                  System Prompt
                  <textarea
                    value={systemPrompt}
                    onChange={e => setSystemPrompt(e.target.value)}
                    rows={10}
                    placeholder="Describe the role and personality of the AI..."
                  />
                </label>
                <label>
                  Model
                  <select value={model} onChange={e => setModel(e.target.value)}>
                    {/* This is an experimental model name that should not be removed from the options. */}
                    {AVAILABLE_MODELS.map(m => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Voice
                  <select value={voice} onChange={e => setVoice(e.target.value)}>
                    {AVAILABLE_VOICES.map(v => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </fieldset>
            </div>
            <div className="sidebar-section">
              <h4 className="sidebar-section-title">Tools</h4>
              <div className="tools-list">
                {tools.map(tool => (
                  <div key={tool.name} className="tool-item">
                    <label className="tool-checkbox-wrapper">
                      <input
                        type="checkbox"
                        id={`tool-checkbox-${tool.name}`}
                        checked={tool.isEnabled}
                        onChange={() => toggleTool(tool.name)}
                        disabled={connected}
                      />
                      <span className="checkbox-visual"></span>
                    </label>
                    <label
                      htmlFor={`tool-checkbox-${tool.name}`}
                      className="tool-name-text"
                    >
                      {tool.name}
                    </label>
                    <div className="tool-actions">
                      <button
                        onClick={() => setEditingTool(tool)}
                        disabled={connected}
                        aria-label={`Edit ${tool.name}`}
                      >
                        <span className="icon">edit</span>
                      </button>
                      <button
                        onClick={() => removeTool(tool.name)}
                        disabled={connected}
                        aria-label={`Delete ${tool.name}`}
                      >
                        <span className="icon">delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => addTool()}
                className="add-tool-button"
                disabled={connected}
              >
                <span className="icon">add</span> Add function call
              </button>
            </div>
            <div className="sidebar-section">
              <h4 className="sidebar-section-title">Example Prompts</h4>
              <div className="prompts-list">
                {prompts.map((prompt, index) => (
                  <div key={index} className="prompt-item">
                    {prompt}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
      {editingTool && (
        <ToolEditorModal
          tool={editingTool}
          onClose={() => setEditingTool(null)}
          onSave={handleSaveTool}
        />
      )}
    </>
  );
}