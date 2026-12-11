'use strict';

const { handleApiRequest } = require('../backend/node-server');

module.exports = async function handler(req, res) {
  return handleApiRequest(req, res);
};
