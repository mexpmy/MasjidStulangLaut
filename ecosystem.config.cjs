module.exports = {
  apps: [
    {
      name: 'masjid-web',
      script: 'node_modules/.bin/serve',
      args: 'dist -l 5174 -s',
      env: {
        NODE_ENV: 'production'
      }
    },

    {
      name: 'masjid-tunnel',
      script: 'cloudflared',
      args: 'tunnel --config tunnel-config.yml run',
      autorestart: true,
      restart_delay: 5000
    }
  ]
}
