// PM2 process file for the backend EC2 (private subnet).
// Usage, from the backend folder:  pm2 start ../deployment/pm2/ecosystem.config.cjs && pm2 save
module.exports = {
  apps: [
    {
      name: 'fc-api',
      cwd: __dirname + '/../../backend',
      script: 'src/server.js',
      instances: 1,
      autorestart: true,
      max_memory_restart: '300M', // t3.micro has 1 GiB of RAM
      env: { NODE_ENV: 'production' },
    },
  ],
};
