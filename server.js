require('dotenv').config();
const fastify = require('fastify')({ logger: true });
const cors = require('@fastify/cors');
const { connectDB, getDB } = require('./config/db');
const healthRoutes = require('./routes/health');

const PORT = process.env.PORT || 5000;

// Register plugins
fastify.register(cors);

// Register routes
fastify.register(healthRoutes, { prefix: '/api' });

// Available as fastify.db() in routes, whether or not MongoDB is up yet
fastify.decorate('db', getDB);

// Start server right away; the database connects in the background
const start = async () => {
  try {
    await fastify.listen({ port: PORT, host: '0.0.0.0' });
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }

  connectDB().catch(() => {
    console.warn('⚠️  Running without database for now: it will connect when MongoDB is available');
  });
};

start();
