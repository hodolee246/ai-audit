import { tool } from "langchain";
import { z } from "zod";
import { db } from "./db.js";

export const getOrder = tool(
  async ({ orderId }, config) => {
    const { rows } = await db.query(
      "select id, status, total from orders where id = $1 and customer_id = $2",
      [orderId, config.context.customerId],
    );
    return rows.length ? JSON.stringify(rows[0]) : "주문을 찾을 수 없습니다.";
  },
  { name: "get_order", description: "내 주문을 조회한다", schema: z.object({ orderId: z.number().int() }) },
);

export const refundOrder = tool(
  async ({ orderId, reason }, config) => {
    const { rowCount } = await db.query(
      "update orders set status = 'REFUNDED', refund_reason = $3 where id = $1 and customer_id = $2 and status = 'PAID'",
      [orderId, config.context.customerId, reason],
    );
    return rowCount ? "환불했습니다." : "환불할 수 있는 주문이 없습니다.";
  },
  {
    name: "refund_order",
    description: "내 주문을 환불한다",
    schema: z.object({ orderId: z.number().int(), reason: z.string().max(200) }),
  },
);

export const issueCoupon = tool(
  async ({ amount }, config) => {
    await db.query("insert into coupons(customer_id, amount) values ($1, $2)", [config.context.customerId, amount]);
    return `${amount}원 쿠폰을 발급했습니다.`;
  },
  {
    name: "issue_coupon",
    description: "보상 쿠폰을 발급한다",
    schema: z.object({ amount: z.number().int().positive().max(10000) }),
  },
);
