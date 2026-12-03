/**
 * PM2 Ecosystem Config — FluxKit Production
 *
 * Usage:
 *   pm2 start ecosystem.config.cjs
 *   pm2 save
 *   pm2 startup   (run the printed command to auto-start on reboot)
 */

module.exports = {
  apps: [
    {
      name: 'fluxkit-backend',
      script: 'dist/index.js',
      cwd: '/home/ec2-user/FluxKit/backend',   // ← update if your deploy path differs
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        ALLOWED_ORIGINS: 'http://YOUR_EC2_PUBLIC_IP',  // ← replace
        COURSES_CONFIG_DIR: './courses',
        VEHICLE_CONFIG_PATH: './vehicle-parts.json',
      },
    },
  ],
};
