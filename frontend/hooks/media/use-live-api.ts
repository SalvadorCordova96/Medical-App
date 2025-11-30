/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/**
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GenAILiveClient } from '../../lib/genai-live-client';
import { LiveConnectConfig, Modality, LiveServerToolCall } from '@google/genai';
import { AudioStreamer } from '../../lib/audio-streamer';
import { audioContext } from '../../lib/utils';
import VolMeterWorket from '../../lib/worklets/vol-meter';
import { FunctionCall, useLogStore, useSettings, useTools } from '@/lib/state';

export type UseLiveApiResults = {
  client: GenAILiveClient;
  connect: (config: LiveConnectConfig) => Promise<void>;
  disconnect: () => void;
  connected: boolean;
  volume: number;
  isSpeaking: boolean;
};

export function useLiveApi({
  apiKey,
}: {
  apiKey: string;
}): UseLiveApiResults {
  const { model } = useSettings();
  const client = useMemo(() => new GenAILiveClient(apiKey, model), [apiKey, model]);

  const audioStreamerRef = useRef<AudioStreamer | null>(null);

  const [volume, setVolume] = useState(0);
  const [connected, setConnected] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  // FIX: Explicitly use `number` as the type for the timeout ref to avoid ambiguity with Node.js's `Timeout` object, which can be inferred incorrectly in some environments.
  const speakingTimeoutRef = useRef<number | null>(null);

  const handleVolumeUpdate = useCallback((ev: MessageEvent) => {
    const currentVolume = ev.data.volume;
    setVolume(currentVolume);

    if (currentVolume > 0.01) {
      // FIX: Simplified the state update. The previous logic was unnecessarily complex.
      setIsSpeaking(true);

      if (speakingTimeoutRef.current) {
        window.clearTimeout(speakingTimeoutRef.current);
      }
      speakingTimeoutRef.current = window.setTimeout(() => {
        setIsSpeaking(false);
      }, 500);
    }
  }, []);

  // register audio for streaming server -> speakers
  useEffect(() => {
    if (!audioStreamerRef.current) {
      audioContext({ id: 'audio-out' }).then((audioCtx: AudioContext) => {
        audioStreamerRef.current = new AudioStreamer(audioCtx);
        audioStreamerRef.current
          .addWorklet<any>('vumeter-out', VolMeterWorket, handleVolumeUpdate)
          .then(() => {
            // Successfully added worklet
          })
          .catch(err => {
            console.error('Error adding worklet:', err);
          });
      });
    }
  }, [audioStreamerRef, handleVolumeUpdate]);

  useEffect(() => {
    const onOpen = () => {
      setConnected(true);
    };

    const onClose = () => {
      setConnected(false);
    };

    const stopAudioStreamer = () => {
      if (audioStreamerRef.current) {
        audioStreamerRef.current.stop();
      }
    };

    const onAudio = (data: ArrayBuffer) => {
      if (audioStreamerRef.current) {
        audioStreamerRef.current.addPCM16(new Uint8Array(data));
      }
    };

    // Bind event listeners
    client.on('open', onOpen);
    client.on('close', onClose);
    client.on('interrupted', stopAudioStreamer);
    client.on('audio', onAudio);

    const onToolCall = (toolCall: LiveServerToolCall) => {
      const functionResponses: any[] = [];

      for (const fc of toolCall.functionCalls) {
        // Handle the dynamic creation of a function call
        if (fc.name === 'create_function_call') {
          try {
            const newTool = fc.args as Omit<FunctionCall, 'isEnabled'>;
            useTools.getState().addTool(newTool);
            
            // Prepare a success response for the model
            functionResponses.push({
              id: fc.id,
              name: fc.name,
              response: { result: `ok, la función ${newTool.name} ha sido creada.` },
            });
          } catch (error) {
            console.error('Failed to create function call:', error);
            functionResponses.push({
              id: fc.id,
              name: fc.name,
              response: { result: `error, no se pudo crear la función.` },
            });
          }
        } else {
          // Default behavior for other function calls
          const triggerMessage = `Triggering function call: **${
            fc.name
          }**\n\`\`\`json\n${JSON.stringify(fc.args, null, 2)}\n\`\`\``;
          useLogStore.getState().addTurn({
            role: 'system',
            text: triggerMessage,
            isFinal: true,
          });

          // Prepare the response
          functionResponses.push({
            id: fc.id,
            name: fc.name,
            response: { result: 'ok' }, // simple, hard-coded function response
          });
        }
      }

      // Log the function call response
      if (functionResponses.length > 0) {
        const responseMessage = `Function call response:\n\`\`\`json\n${JSON.stringify(
          functionResponses,
          null,
          2,
        )}\n\`\`\``;
        useLogStore.getState().addTurn({
          role: 'system',
          text: responseMessage,
          isFinal: true,
        });
      }

      client.sendToolResponse({ functionResponses: functionResponses });
    };

    client.on('toolcall', onToolCall);

    return () => {
      // Clean up event listeners
      client.off('open', onOpen);
      client.off('close', onClose);
      client.off('interrupted', stopAudioStreamer);
      client.off('audio', onAudio);
      client.off('toolcall', onToolCall);
    };
  }, [client]);

  const connect = useCallback(
    async (config: LiveConnectConfig) => {
      if (!config) {
        throw new Error('config has not been set');
      }
      client.disconnect();
      await client.connect(config);
    },
    [client],
  );

  const disconnect = useCallback(async () => {
    client.disconnect();
    setConnected(false);
    setIsSpeaking(false);
    if (speakingTimeoutRef.current) {
      // FIX: Use `window.clearTimeout` to avoid ambiguity with Node.js's `clearTimeout` and ensure the correct browser-based timer function is called.
      window.clearTimeout(speakingTimeoutRef.current);
    }
  }, [setConnected, client]);

  return {
    client,
    connect,
    connected,
    disconnect,
    volume,
    isSpeaking,
  };
}
