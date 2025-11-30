/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

interface ParticleVisualizerProps {
    isRecording: boolean;
    isSpeaking: boolean;
    isThinking: boolean;
    onToggleRecording: () => void;
    volume: number;
}

const ParticleVisualizer: React.FC<ParticleVisualizerProps> = ({
    isRecording,
    isSpeaking,
    isThinking,
    onToggleRecording,
    volume,
}) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const stateRef = useRef({ isRecording, isSpeaking, isThinking, volume });

    useEffect(() => {
        stateRef.current = { isRecording, isSpeaking, isThinking, volume };
    }, [isRecording, isSpeaking, isThinking, volume]);

    useEffect(() => {
        if (!mountRef.current) return;

        let animationFrameId: number;
        let camera: THREE.PerspectiveCamera, scene: THREE.Scene, renderer: THREE.WebGLRenderer;
        let group: THREE.Group;
        const particlesData: { velocity: THREE.Vector3, numConnections: number }[] = [];
        let positions: Float32Array, colors: Float32Array;
        let particles: THREE.BufferGeometry, pointCloud: THREE.Points, linesMesh: THREE.LineSegments;
        let sphereMesh: THREE.Mesh;

        const maxParticleCount = 1000;
        const particleCount = 226;
        const r = 800;
        const rHalf = r / 2;

        const effectController = {
            minDistance: 146.74,
            limitConnections: false,
            maxConnections: 0,
        };

        const init = () => {
            const container = mountRef.current!;

            camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 1, 4000);
            camera.position.z = 1750;

            scene = new THREE.Scene();
            scene.add(new THREE.AmbientLight(0x404040, 2));
            const pointLight = new THREE.PointLight(0xffffff, 2);
            camera.add(pointLight);
            scene.add(camera);
            
            group = new THREE.Group();
            scene.add(group);

            const segments = maxParticleCount * maxParticleCount;
            positions = new Float32Array(segments * 3);
            colors = new Float32Array(segments * 3);

            const pMaterial = new THREE.PointsMaterial({
                color: 0xFFFFFF,
                size: 3,
                blending: THREE.AdditiveBlending,
                transparent: true,
                sizeAttenuation: false,
            });

            particles = new THREE.BufferGeometry();
            const particlePositions = new Float32Array(maxParticleCount * 3);

            for (let i = 0; i < maxParticleCount; i++) {
                const x = Math.random() * r - rHalf;
                const y = Math.random() * r - rHalf;
                const z = Math.random() * r - rHalf;

                particlePositions[i * 3] = x;
                particlePositions[i * 3 + 1] = y;
                particlePositions[i * 3 + 2] = z;

                particlesData.push({
                    velocity: new THREE.Vector3(-1 + Math.random() * 2, -1 + Math.random() * 2, -1 + Math.random() * 2),
                    numConnections: 0,
                });
            }

            particles.setDrawRange(0, particleCount);
            particles.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3).setUsage(THREE.DynamicDrawUsage));

            pointCloud = new THREE.Points(particles, pMaterial);
            group.add(pointCloud);

            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
            geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3).setUsage(THREE.DynamicDrawUsage));
            geometry.computeBoundingSphere();
            geometry.setDrawRange(0, 0);

            const material = new THREE.LineBasicMaterial({
                vertexColors: true,
                blending: THREE.AdditiveBlending,
                transparent: true,
            });

            linesMesh = new THREE.LineSegments(geometry, material);
            group.add(linesMesh);

            // Elastic sphere
            const sphereGeometry = new THREE.SphereGeometry(rHalf, 48, 48);
            const sphereMaterial = new THREE.MeshPhongMaterial({
                color: 0x2266aa,
                specular: 0x00ffff,
                shininess: 20,
                transparent: true,
                opacity: 0.1,
                blending: THREE.AdditiveBlending,
                side: THREE.DoubleSide,
                depthWrite: false,
            });

            sphereMesh = new THREE.Mesh(sphereGeometry, sphereMaterial);
            sphereMesh.geometry.userData.originalPositions = Float32Array.from(sphereMesh.geometry.attributes.position.array);
            sphereMesh.geometry.userData.velocities = Array.from({ length: sphereMesh.geometry.attributes.position.count }, () => new THREE.Vector3());
            group.add(sphereMesh);


            renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
            renderer.setPixelRatio(window.devicePixelRatio);
            renderer.setSize(window.innerWidth, window.innerHeight);
            container.appendChild(renderer.domElement);

            window.addEventListener('resize', onWindowResize);
        };

        const onWindowResize = () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        };

        const animate = () => {
            animationFrameId = requestAnimationFrame(animate);

            const { isRecording, isThinking, volume } = stateRef.current;
            const particlePositions = (pointCloud.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array;

            let vertexpos = 0;
            let colorpos = 0;
            let numConnected = 0;

            for (let i = 0; i < particleCount; i++) particlesData[i].numConnections = 0;

            const speedMultiplier = (isRecording || isThinking) ? 2.5 : 1;
            const baseColor = new THREE.Color(0xffffff);
            const recordingColor = new THREE.Color('hsl(217, 91%, 60%)');
            const thinkingColor = new THREE.Color('hsl(45, 100%, 60%)'); // Gold for activating

            let finalColor = baseColor;
            if (isRecording) {
                finalColor = recordingColor;
            } else if (isThinking) {
                finalColor = thinkingColor;
            }

            for (let i = 0; i < particleCount; i++) {
                const particleData = particlesData[i];
                particlePositions[i * 3] += particleData.velocity.x * speedMultiplier;
                particlePositions[i * 3 + 1] += particleData.velocity.y * speedMultiplier;
                particlePositions[i * 3 + 2] += particleData.velocity.z * speedMultiplier;

                if (particlePositions[i * 3 + 1] < -rHalf || particlePositions[i * 3 + 1] > rHalf) particleData.velocity.y = -particleData.velocity.y;
                if (particlePositions[i * 3] < -rHalf || particlePositions[i * 3] > rHalf) particleData.velocity.x = -particleData.velocity.x;
                if (particlePositions[i * 3 + 2] < -rHalf || particlePositions[i * 3 + 2] > rHalf) particleData.velocity.z = -particleData.velocity.z;

                for (let j = i + 1; j < particleCount; j++) {
                    const particleDataB = particlesData[j];
                    const dx = particlePositions[i * 3] - particlePositions[j * 3];
                    const dy = particlePositions[i * 3 + 1] - particlePositions[j * 3 + 1];
                    const dz = particlePositions[i * 3 + 2] - particlePositions[j * 3 + 2];
                    const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);

                    if (dist < effectController.minDistance) {
                        particleData.numConnections++;
                        particleDataB.numConnections++;
                        const alpha = 1.0 - dist / effectController.minDistance;

                        positions[vertexpos++] = particlePositions[i * 3];
                        positions[vertexpos++] = particlePositions[i * 3 + 1];
                        positions[vertexpos++] = particlePositions[i * 3 + 2];
                        positions[vertexpos++] = particlePositions[j * 3];
                        positions[vertexpos++] = particlePositions[j * 3 + 1];
                        positions[vertexpos++] = particlePositions[j * 3 + 2];
                        
                        colors[colorpos++] = finalColor.r * alpha;
                        colors[colorpos++] = finalColor.g * alpha;
                        colors[colorpos++] = finalColor.b * alpha;
                        colors[colorpos++] = finalColor.r * alpha;
                        colors[colorpos++] = finalColor.g * alpha;
                        colors[colorpos++] = finalColor.b * alpha;

                        numConnected++;
                    }
                }
            }

            linesMesh.geometry.setDrawRange(0, numConnected * 2);
            linesMesh.geometry.attributes.position.needsUpdate = true;
            linesMesh.geometry.attributes.color.needsUpdate = true;
            pointCloud.geometry.attributes.position.needsUpdate = true;

            // Animate sphere
            if (sphereMesh) {
                const sphereMaterial = sphereMesh.material as THREE.MeshPhongMaterial;
                if (isThinking) {
                    sphereMaterial.color.set(thinkingColor);
                    sphereMaterial.opacity = 0.15;
                } else {
                    sphereMaterial.color.set(0x2266aa);
                    sphereMaterial.opacity = 0.1;
                }

                const originalPositions = sphereMesh.geometry.userData.originalPositions;
                const spherePositions = sphereMesh.geometry.attributes.position.array as Float32Array;
                const velocities = sphereMesh.geometry.userData.velocities as THREE.Vector3[];

                const influenceRadiusSq = 150 * 150;
                const repulsionStrength = 5.0 + (volume * 150.0);
                const elasticity = 0.05;
                const damping = 0.95;

                for (let i = 0; i < spherePositions.length; i += 3) {
                    const originalVertex = new THREE.Vector3(originalPositions[i], originalPositions[i + 1], originalPositions[i + 2]);
                    const currentVertex = new THREE.Vector3(spherePositions[i], spherePositions[i + 1], spherePositions[i + 2]);
                    const velocity = velocities[i / 3];

                    const springForce = originalVertex.clone().sub(currentVertex).multiplyScalar(elasticity);
                    velocity.add(springForce);

                    for (let p = 0; p < particleCount; p++) {
                        if (particlesData[p].numConnections > 0) {
                            const particle = new THREE.Vector3(particlePositions[p * 3], particlePositions[p * 3 + 1], particlePositions[p * 3 + 2]);
                            const distSq = currentVertex.distanceToSquared(particle);
                            
                            if (distSq < influenceRadiusSq) {
                                const force = currentVertex.clone().sub(particle).normalize().multiplyScalar(repulsionStrength * (1.0 - distSq / influenceRadiusSq));
                                velocity.add(force);
                            }
                        }
                    }
                    
                    velocity.multiplyScalar(damping);
                    spherePositions[i] += velocity.x;
                    spherePositions[i + 1] += velocity.y;
                    spherePositions[i + 2] += velocity.z;
                }

                sphereMesh.geometry.attributes.position.needsUpdate = true;
                sphereMesh.geometry.computeVertexNormals();
            }

            const time = Date.now() * 0.001;
            group.rotation.y = time * 0.1;
            renderer.render(scene, camera);
        };

        init();
        animate();

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', onWindowResize);
            if (mountRef.current && renderer.domElement) {
                if (mountRef.current.contains(renderer.domElement)) {
                    mountRef.current.removeChild(renderer.domElement);
                }
            }
            scene.traverse(object => {
                if (object instanceof THREE.Mesh || object instanceof THREE.Points || object instanceof THREE.LineSegments) {
                    if (object.geometry) object.geometry.dispose();
                    if (object.material) {
                         if (Array.isArray(object.material)) {
                            object.material.forEach(material => material.dispose());
                        } else {
                            (object.material as THREE.Material).dispose();
                        }
                    }
                }
            });
             if (renderer) renderer.dispose();
        };
    }, []);

    return <div ref={mountRef} onClick={onToggleRecording} className="particle-visualizer-container" />;
};

export default ParticleVisualizer;
