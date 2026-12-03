module.exports = {
  apps: [
    {
      name: 'fluxkit-backend',
      script: 'dist/index.js',
      cwd: '/home/ec2-user/FluxKit/backend',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '300M',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
        ALLOWED_ORIGINS: 'http://YOUR_EC2_PUBLIC_IP',
        COURSES_CONFIG_DIR: './courses',
        VEHICLE_CONFIG_PATH: './vehicle-parts.json',
      },
    },
  ],
};
