/* Pure order state machine — safe to import from client AND server. */

export type OrderStatus =
  | "PENDING_PAYMENT"
  | "PENDING_CONFIRMATION"
  | "PAID"
  | "PROCESSING"
  | "PACKED"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "REFUNDED";

export type OrderItem = {
  slug: string;
  name: string;
  price: number;
  qty: number;
  size?: string | null;
  color?: string | null;
};

export type TimelineEntry = {
  status: OrderStatus;
  at: string;
  by: string;
  note?: string;
};

export type Order = {
  orderNumber: string;
  customer: {
    name: string;
    phone: string;
    email?: string;
    governorate: string;
    address: string;
    notes?: string;
    payment: string;
  };
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  currency: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  timeline: TimelineEntry[];
  paymentRef?: string;
};

export type Notification = {
  id: string;
  orderNumber: string;
  channel: "EMAIL" | "WHATSAPP";
  to: string;
  subject: string;
  body: string;
  /**
   * SENT      — actually dispatched (SMTP accepted it, or admin clicked send)
   * SIMULATED — demo mode: SMTP not configured / no WhatsApp API yet
   * FAILED    — SMTP was configured but the send errored
   * SKIPPED   — no destination address on the order (e.g. no email given)
   */
  status: "SENT" | "SIMULATED" | "FAILED" | "SKIPPED";
  createdAt: string;
};

export type Action =
  | "pay"
  | "confirm"
  | "pack"
  | "ship"
  | "deliver"
  | "cancel"
  | "refund";

export const TRANSITIONS: Record<OrderStatus, Partial<Record<Action, OrderStatus>>> = {
  PENDING_PAYMENT: { pay: "PAID", cancel: "CANCELLED" },
  PENDING_CONFIRMATION: { confirm: "PROCESSING", cancel: "CANCELLED" },
  PAID: { pack: "PACKED", cancel: "REFUNDED" },
  PROCESSING: { pack: "PACKED", cancel: "REFUNDED" },
  PACKED: { ship: "SHIPPED", cancel: "REFUNDED" },
  SHIPPED: { deliver: "DELIVERED" },
  DELIVERED: { refund: "REFUNDED" },
  CANCELLED: {},
  REFUNDED: {},
};

export const ACTION_LABELS: Record<Action, string> = {
  pay: "تم الدفع",
  confirm: "تأكيد وبدء التجهيز",
  pack: "تجهيز وتعبئة",
  ship: "تسليم لشركة الشحن",
  deliver: "تم التسليم للعميل",
  cancel: "إلغاء الطلب",
  refund: "استرداد المبلغ",
};

export const STATUS_AR: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "بانتظار الدفع",
  PENDING_CONFIRMATION: "بانتظار التأكيد",
  PAID: "مدفوع",
  PROCESSING: "قيد التجهيز",
  PACKED: "جاهز/معبأ",
  SHIPPED: "تم الشحن",
  DELIVERED: "تم التسليم",
  CANCELLED: "ملغي",
  REFUNDED: "مسترد",
};

export function allowedActions(status: OrderStatus): Action[] {
  return Object.keys(TRANSITIONS[status] ?? {}) as Action[];
}

export function statusMessage(
  status: OrderStatus,
  order: Order
): { subject: string; body: string } | null {
  const name = order.customer.name.split(" ")[0] || "عميلنا";
  const items = order.items.map((i) => `${i.name} ×${i.qty}`).join("، ");
  switch (status) {
    case "PENDING_CONFIRMATION":
      return {
        subject: `تم استلام طلبك ${order.orderNumber}`,
        body: `أهلاً ${name}، استلمنا طلبك (${items}) بمبلغ ${order.total} ج.م. سنتواصل معك لتأكيده قبل الشحن — لا حاجة لأي إجراء الآن.`,
      };
    case "PENDING_PAYMENT":
      return {
        subject: `طلبك ${order.orderNumber} بانتظار إتمام الدفع`,
        body: `أهلاً ${name}، طلبك (${items}) بانتظار إتمام الدفع بمبلغ ${order.total} ج.م. أكمل الدفع من رابط الطلب ليبدأ التجهيز فورًا.`,
      };
    case "PAID":
      return {
        subject: `تم استلام دفعك — طلب ${order.orderNumber}`,
        body: `أهلاً ${name}، استلمنا دفع بمبلغ ${order.total} ج.م لطلبك (${items}). سنبدأ التجهيز الآن.`,
      };
    case "PROCESSING":
      return {
        subject: `جارٍ تجهيز طلبك ${order.orderNumber}`,
        body: `أهلاً ${name}، طلبك (${items}) قيد التجهيز حاليًا وسنرسله قريبًا.`,
      };
    case "PACKED":
      return {
        subject: `طلبك جاهز للشحن ${order.orderNumber}`,
        body: `أهلاً ${name}، تم تعبئة طلبك (${items}) وهو جاهز للتسليم لشركة الشحن.`,
      };
    case "SHIPPED":
      return {
        subject: `طلبك في الطريق ${order.orderNumber}`,
        body: `أهلاً ${name}، طلبك (${items}) شُحن الآن ويتجه إلى ${order.customer.governorate}. رقم الشحنة: ${order.orderNumber}.`,
      };
    case "DELIVERED":
      return {
        subject: `تم تسليم طلبك ${order.orderNumber} ✓`,
        body: `أهلاً ${name}، سُلّم طلبك (${items}) بنجاح. إذا كان لديك أي ملاحظة نحن هنا للمساعدة. لا تنسَ تقييم المنتجات!`,
      };
    case "CANCELLED":
      return {
        subject: `تم إلغاء طلبك ${order.orderNumber}`,
        body: `أهلاً ${name}، تم إلغاء طلبك (${items}). إن كان هناك أي سبب نساعدك في إعادة الطلب في أي وقت.`,
      };
    case "REFUNDED":
      return {
        subject: `تم استرداد مبلغ طلبك ${order.orderNumber}`,
        body: `أهلاً ${name}، تم استرداد مبلغ ${order.total} ج.م لطلبك (${items}) بنفس وسيلة الدفع. سيظهر خلال حسب مدة البنك/المحفظة.`,
      };
    default:
      return null;
  }
}
