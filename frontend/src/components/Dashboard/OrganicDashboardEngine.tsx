/**
 * Motor de Dashboard Orgánico - Sistema Cardiovascular Animado
 * Motor que controla las animaciones de "respiración" y "pulso" del dashboard
 */

import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { DashboardOrganicData } from '../../services/dashboardService';

interface OrganicDashboardEngineProps {
  data: DashboardOrganicData;
  respiration: number;
  theme: 'light' | 'dark' | 'organic';
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
  };
}

interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  opacity: number;
  life: number;
  maxLife: number;
}

export const OrganicDashboardEngine: React.FC<OrganicDashboardEngineProps> = ({
  data,
  respiration,
  theme,
  colors
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const particlesRef = useRef<Particle[]>([]);
  const timeRef = useRef<number>(0);

  // Configuración del sistema orgánico
  const organicConfig = {
    heartBeatInterval: Math.max(500, 2000 / respiration), // BPM basado en respiración
    particleGenerationRate: 2 * respiration, // Partículas por segundo
    flowSpeed: 0.5 * respiration, // Velocidad del flujo de datos
    breathingIntensity: 0.05 * respiration, // Intensidad de la respiración
    neuralActivityLevel: Object.values(data.organic_system).reduce(
      (sum, organ) => sum + organ.activity_level, 0
    ) / Object.values(data.organic_system).length,
    urgencyFluctuations: data.predictive_analytics.urgency_index * 0.1
  };

  // Inicializar partículas
  const initParticles = () => {
    const particles: Particle[] = [];
    const canvas = canvasRef.current;
    if (!canvas) return particles;

    for (let i = 0; i < 20; i++) {
      particles.push({
        id: `particle-${i}`,
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * organicConfig.flowSpeed,
        vy: (Math.random() - 0.5) * organicConfig.flowSpeed,
        size: Math.random() * 4 + 2,
        color: colors.primary,
        opacity: Math.random() * 0.5 + 0.3,
        life: 0,
        maxLife: 60 + Math.random() * 40
      });
    }

    return particles;
  };

  // Actualizar partículas
  const updateParticles = (particles: Particle[], deltaTime: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return particles;

    return particles.map(particle => {
      // Mover partícula
      particle.x += particle.vx * deltaTime;
      particle.y += particle.vy * deltaTime;
      
      // Incrementar vida
      particle.life++;
      
      // Rebotar en bordes
      if (particle.x <= 0 || particle.x >= canvas.width) {
        particle.vx *= -1;
      }
      if (particle.y <= 0 || particle.y >= canvas.height) {
        particle.vy *= -1;
      }
      
      // Mantener dentro del canvas
      particle.x = Math.max(0, Math.min(canvas.width, particle.x));
      particle.y = Math.max(0, Math.min(canvas.height, particle.y));
      
      // Fade out basado en vida
      const lifeRatio = particle.life / particle.maxLife;
      particle.opacity = Math.max(0, 0.8 * (1 - lifeRatio));
      
      // Regenerar partícula si ha vivido lo suficiente
      if (particle.life >= particle.maxLife) {
        return {
          ...particle,
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * organicConfig.flowSpeed,
          vy: (Math.random() - 0.5) * organicConfig.flowSpeed,
          life: 0,
          opacity: Math.random() * 0.5 + 0.3
        };
      }
      
      return particle;
    });
  };

  // Dibujar partículas
  const drawParticles = (ctx: CanvasRenderingContext2D, particles: Particle[]) => {
    particles.forEach(particle => {
      ctx.save();
      ctx.globalAlpha = particle.opacity;
      ctx.fillStyle = particle.color;
      
      // Crear efecto de resplandor
      const gradient = ctx.createRadialGradient(
        particle.x, particle.y, 0,
        particle.x, particle.y, particle.size * 2
      );
      gradient.addColorStop(0, particle.color);
      gradient.addColorStop(1, 'transparent');
      
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * 2, 0, Math.PI * 2);
      ctx.fill();
      
      // Dibujar núcleo de la partícula
      ctx.fillStyle = particle.color;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.restore();
    });
  };

  // Dibujar ondas de respiración
  const drawBreathingWaves = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const waveCount = 5;
    const time = timeRef.current / 1000; // Convertir a segundos
    
    for (let i = 0; i < waveCount; i++) {
      const amplitude = 20 + i * 10;
      const frequency = 0.5 + i * 0.2;
      const phase = i * Math.PI / 3;
      
      ctx.save();
      ctx.globalAlpha = 0.1 + i * 0.05;
      ctx.strokeStyle = colors.primary;
      ctx.lineWidth = 2;
      
      ctx.beginPath();
      
      for (let x = 0; x < width; x += 4) {
        const y = height / 2 + 
          Math.sin((x * frequency + time * organicConfig.heartBeatInterval / 1000 + phase) * 0.01) * 
          amplitude * Math.sin(time * organicConfig.heartBeatInterval / 1000);
        
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      
      ctx.stroke();
      ctx.restore();
    }
  };

  // Dibujar flujo de datos
  const drawDataFlow = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
    const connections = Object.values(data.organic_system).flatMap(organ => 
      organ.connections.map(target => ({
        from: organ.name,
        to: target,
        intensity: organ.activity_level,
        health: organ.health
      }))
    );

    connections.forEach((connection, index) => {
      const source = Object.entries(data.organic_system).find(([key, organ]) => organ.name === connection.from);
      const target = Object.entries(data.organic_system).find(([key, organ]) => organ.name === connection.to);
      
      if (!source || !target) return;

      const [sourceKey, sourceOrgan] = source;
      const [targetKey, targetOrgan] = target;

      // Calcular posiciones de los órganos en una布局 circular
      const organCount = Object.keys(data.organic_system).length;
      const sourceIndex = Object.keys(data.organic_system).indexOf(sourceKey);
      const targetIndex = Object.keys(data.organic_system).indexOf(targetKey);
      
      const angle1 = (sourceIndex / organCount) * Math.PI * 2;
      const angle2 = (targetIndex / organCount) * Math.PI * 2;
      
      const radius = Math.min(width, height) * 0.3;
      const centerX = width / 2;
      const centerY = height / 2;
      
      const x1 = centerX + Math.cos(angle1) * radius;
      const y1 = centerY + Math.sin(angle1) * radius;
      const x2 = centerX + Math.cos(angle2) * radius;
      const y2 = centerY + Math.sin(angle2) * radius;

      // Dibujar conexión con efecto de flujo
      const time = timeRef.current;
      const pulsePhase = (time + index * 200) % organicConfig.heartBeatInterval;
      const pulseIntensity = Math.sin((pulsePhase / organicConfig.heartBeatInterval) * Math.PI * 2) * 0.5 + 0.5;
      
      ctx.save();
      ctx.globalAlpha = connection.intensity * 0.3 + pulseIntensity * 0.4;
      
      // Gradiente de la línea
      const gradient = ctx.createLinearGradient(x1, y1, x2, y2);
      gradient.addColorStop(0, colors.primary);
      gradient.addColorStop(0.5, colors.secondary);
      gradient.addColorStop(1, colors.accent);
      
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 2 + connection.intensity * 4;
      ctx.lineCap = 'round';
      
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      
      ctx.restore();
    });
  };

  // Animación principal
  const animate = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const currentTime = Date.now();
    const deltaTime = currentTime - timeRef.current;
    timeRef.current = currentTime;

    // Limpiar canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Dibujar ondas de respiración
    drawBreathingWaves(ctx, canvas.width, canvas.height);

    // Dibujar flujo de datos
    drawDataFlow(ctx, canvas.width, canvas.height);

    // Actualizar y dibujar partículas
    particlesRef.current = updateParticles(particlesRef.current, deltaTime);
    drawParticles(ctx, particlesRef.current);

    // Continuar animación
    animationRef.current = requestAnimationFrame(animate);
  };

  // Efectos de inicialización
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Configurar canvas
    const resizeCanvas = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    resizeCanvas();
    particlesRef.current = initParticles();
    
    // Iniciar animación
    animationRef.current = requestAnimationFrame(animate);

    // Manejar redimensionamiento
    const handleResize = () => {
      resizeCanvas();
      particlesRef.current = initParticles();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Generar nuevas partículas basado en la actividad del sistema
  useEffect(() => {
    if (particlesRef.current.length < 20 + organicConfig.urgencyFluctuations * 10) {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const newParticle: Particle = {
        id: `particle-${Date.now()}`,
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * organicConfig.flowSpeed,
        vy: (Math.random() - 0.5) * organicConfig.flowSpeed,
        size: Math.random() * 6 + 3,
        color: data.organic_insights.system_emotion === 'stressed' ? colors.accent : colors.primary,
        opacity: Math.random() * 0.7 + 0.3,
        life: 0,
        maxLife: 80 + Math.random() * 60
      };

      particlesRef.current.push(newParticle);
    }
  }, [respiration, data.predictive_analytics.urgency_index]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      {/* Canvas de fondo animado */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        style={{
          background: `radial-gradient(ellipse at center, ${colors.background}80 0%, transparent 70%)`
        }}
      />
      
      {/* Partículas flotantes de UI */}
      <div className="absolute inset-0">
        {Array.from({ length: 6 }, (_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 rounded-full"
            style={{
              backgroundColor: i % 2 === 0 ? colors.primary : colors.secondary,
              opacity: 0.6
            }}
            animate={{
              x: [
                Math.random() * window.innerWidth,
                Math.random() * window.innerWidth,
                Math.random() * window.innerWidth
              ],
              y: [
                Math.random() * window.innerHeight,
                Math.random() * window.innerHeight,
                Math.random() * window.innerHeight
              ],
              scale: [1, 1.5, 1],
              opacity: [0.3, 0.8, 0.3]
            }}
            transition={{
              duration: 8 + i * 2,
              repeat: Infinity,
              ease: "easeInOut",
              delay: i * 0.5
            }}
          />
        ))}
      </div>

      {/* Efectos de respiración en las esquinas */}
      <motion.div
        className="absolute top-4 left-4 w-16 h-16 rounded-full"
        style={{
          background: `radial-gradient(circle, ${colors.primary}40 0%, transparent 70%)`
        }}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.6, 0.3]
        }}
        transition={{
          duration: 3 / respiration,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      <motion.div
        className="absolute bottom-4 right-4 w-12 h-12 rounded-full"
        style={{
          background: `radial-gradient(circle, ${colors.secondary}40 0%, transparent 70%)`
        }}
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.4, 0.7, 0.4]
        }}
        transition={{
          duration: 2.5 / respiration,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1.5
        }}
      />

      {/* Ondas de energía en los bordes */}
      <motion.div
        className="absolute top-0 left-0 w-full h-1"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${colors.primary}60 50%, transparent 100%)`
        }}
        animate={{
          x: ['-100%', '100%'],
          opacity: [0, 1, 0]
        }}
        transition={{
          duration: 4,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      <motion.div
        className="absolute bottom-0 right-0 w-1 h-full"
        style={{
          background: `linear-gradient(0deg, transparent 0%, ${colors.secondary}60 50%, transparent 100%)`
        }}
        animate={{
          y: ['100%', '-100%'],
          opacity: [0, 1, 0]
        }}
        transition={{
          duration: 3.5,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 2
        }}
      />

      {/* Overlay de temperatura del sistema */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: data.organic_insights.system_temperature === 'hot' 
            ? `radial-gradient(circle, ${colors.accent}10 0%, transparent 50%)`
            : data.organic_insights.system_temperature === 'optimal'
            ? `radial-gradient(circle, ${colors.primary}05 0%, transparent 50%)`
            : 'transparent',
          mixBlendMode: 'multiply'
        }}
        animate={{
          opacity: [0.3, 0.6, 0.3]
        }}
        transition={{
          duration: 5,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
    </div>
  );
};