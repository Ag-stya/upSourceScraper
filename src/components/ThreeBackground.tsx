'use client';
import { useEffect, useRef } from 'react';

export default function ThreeBackground() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current) return;
    let destroyed = false;

    import('three').then(THREE => {
      if (destroyed) return;
      const container = mountRef.current!;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
      camera.position.z = 30;

      const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.appendChild(renderer.domElement);

      // Particles
      const count = 300;
      const geo = new THREE.BufferGeometry();
      const pos = new Float32Array(count * 3);
      const vel = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        pos[i*3] = (Math.random()-0.5)*60;
        pos[i*3+1] = (Math.random()-0.5)*40;
        pos[i*3+2] = (Math.random()-0.5)*30;
        vel[i*3] = (Math.random()-0.5)*0.01;
        vel[i*3+1] = (Math.random()-0.5)*0.01;
        vel[i*3+2] = 0;
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

      const mat = new THREE.PointsMaterial({
        color: 0x4d9dff, size: 0.12, transparent: true, opacity: 0.6,
        blending: THREE.AdditiveBlending, sizeAttenuation: true,
      });
      const particles = new THREE.Points(geo, mat);
      scene.add(particles);

      // Connection lines
      const lineMat = new THREE.LineBasicMaterial({ color: 0x0070f3, transparent: true, opacity: 0.08 });
      const lineGeo = new THREE.BufferGeometry();
      const linePositions = new Float32Array(count * count * 6);
      lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
      const lines = new THREE.LineSegments(lineGeo, lineMat);
      scene.add(lines);

      // Floating mesh sphere
      const sphereGeo = new THREE.IcosahedronGeometry(6, 2);
      const sphereMat = new THREE.MeshBasicMaterial({ color: 0x0070f3, wireframe: true, transparent: true, opacity: 0.06 });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      sphere.position.set(8, -2, -10);
      scene.add(sphere);

      const sphere2Geo = new THREE.IcosahedronGeometry(4, 1);
      const sphere2Mat = new THREE.MeshBasicMaterial({ color: 0x7c5cbf, wireframe: true, transparent: true, opacity: 0.04 });
      const sphere2 = new THREE.Mesh(sphere2Geo, sphere2Mat);
      sphere2.position.set(-10, 5, -8);
      scene.add(sphere2);

      let mouse = { x: 0, y: 0 };
      const onMouse = (e: MouseEvent) => {
        mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
        mouse.y = -(e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener('mousemove', onMouse);

      const animate = () => {
        if (destroyed) return;
        requestAnimationFrame(animate);

        const positions = geo.attributes.position.array as Float32Array;
        for (let i = 0; i < count; i++) {
          positions[i*3] += vel[i*3];
          positions[i*3+1] += vel[i*3+1];
          if (Math.abs(positions[i*3]) > 30) vel[i*3] *= -1;
          if (Math.abs(positions[i*3+1]) > 20) vel[i*3+1] *= -1;
        }
        geo.attributes.position.needsUpdate = true;

        // Update connection lines
        let lineIdx = 0;
        const lp = lineGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < count; i++) {
          for (let j = i+1; j < count; j++) {
            const dx = positions[i*3]-positions[j*3];
            const dy = positions[i*3+1]-positions[j*3+1];
            const dz = positions[i*3+2]-positions[j*3+2];
            const dist = Math.sqrt(dx*dx+dy*dy+dz*dz);
            if (dist < 8 && lineIdx < count*count*6-6) {
              lp[lineIdx++]=positions[i*3]; lp[lineIdx++]=positions[i*3+1]; lp[lineIdx++]=positions[i*3+2];
              lp[lineIdx++]=positions[j*3]; lp[lineIdx++]=positions[j*3+1]; lp[lineIdx++]=positions[j*3+2];
            }
          }
        }
        for (let i = lineIdx; i < lp.length; i++) lp[i] = 0;
        lineGeo.attributes.position.needsUpdate = true;
        lineGeo.setDrawRange(0, lineIdx / 3);

        sphere.rotation.x += 0.002; sphere.rotation.y += 0.003;
        sphere2.rotation.x -= 0.001; sphere2.rotation.y += 0.002;

        camera.position.x += (mouse.x * 3 - camera.position.x) * 0.02;
        camera.position.y += (mouse.y * 2 - camera.position.y) * 0.02;
        camera.lookAt(0, 0, 0);

        renderer.render(scene, camera);
      };
      animate();

      const onResize = () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
      };
      window.addEventListener('resize', onResize);

      return () => {
        destroyed = true;
        window.removeEventListener('mousemove', onMouse);
        window.removeEventListener('resize', onResize);
        container.removeChild(renderer.domElement);
        renderer.dispose();
      };
    });
  }, []);

  return <div ref={mountRef} className="absolute inset-0 z-0" />;
}
