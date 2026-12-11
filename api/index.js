'use strict';

const { handleApiRequest } = require('../server');

module.exports = async function handler(req, res) {
  return handleApiRequest(req, res);
};
