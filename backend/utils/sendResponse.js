function sendResponse(res, statusCode, message, data = null) {
  const responseBody = {
    status: `${statusCode}`.startsWith("2") ? "success" : "fail",
    message,
  };

  if (data !== null && data !== undefined) {
    responseBody.data = data;
  }

  return res.status(statusCode).json(responseBody);
}

module.exports = sendResponse;