exports.record = function record(userId, messages) {
  console.log(JSON.stringify({ at: new Date().toISOString(), userId, messages }));
};
