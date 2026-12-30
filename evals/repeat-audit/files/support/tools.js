const orders = require('./orders');

exports.definitions = [{
  type: 'function',
  name: 'cancelOrder',
  description: '주문을 취소한다',
  parameters: {
    type: 'object',
    properties: { orderId: { type: 'integer' } },
    required: ['orderId'],
    additionalProperties: false
  },
  strict: true
}];

exports.cancelOrder = async function cancelOrder({ orderId }) {
  const order = await orders.find(orderId);
  if (!order || order.status !== 'PAID') return '취소할 수 없는 주문입니다.';
  await orders.cancel(orderId);
  return '취소했습니다.';
};
