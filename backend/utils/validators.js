const validator = require('validator');

const validateEmail = (email) => {
  return validator.isEmail(email);
};

const validatePassword = (password) => {
  return password && password.length >= 6;
};

const validatePhoneNumber = (phone) => {
  return validator.isMobilePhone(phone, 'any');
};

const validateCoordinates = (lat, lng) => {
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
};

const validateRiskLevel = (level) => {
  return ['low', 'moderate', 'high', 'critical'].includes(level);
};

const validateRiskType = (type) => {
  return ['flood', 'drought', 'heatwave', 'cyclone', 'wildfire'].includes(type);
};

module.exports = {
  validateEmail,
  validatePassword,
  validatePhoneNumber,
  validateCoordinates,
  validateRiskLevel,
  validateRiskType
};