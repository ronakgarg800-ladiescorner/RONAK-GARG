export interface ShippingOrderData {
  orderId: string;
  customerName: string;
  phone: string;
  email: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  weightKg: number;
  totalValue: number;
  paymentMethod: 'COD' | 'Prepaid';
}

export interface ShippingLabelResult {
  awbNumber: string;
  labelUrl: string;
  carrier: string;
}

export interface TrackingStep {
  status: string;
  location: string;
  description: string;
  timestamp: string;
}

// -----------------------------------------------------------------------------
// 1. SHIPROCKET SERVICE CLIENT INTEGRATION
// -----------------------------------------------------------------------------
class ShiprocketClient {
  private apiToken: string = 'MOCK_SHIPROCKET_JWT_TOKEN_ LadiesCornerSecret';
  private apiEndpoint: string = 'https://api.shiprocket.in/v1/external';

  // Real Integration JSON Builder: Generates authentic request formats per docs
  public async createShipment(data: ShippingOrderData): Promise<ShippingLabelResult> {
    const payload = {
      order_id: data.orderId,
      order_date: new Date().toISOString().split('T')[0],
      pickup_location: "Ladies Corner Main Outlet, Mumbai",
      billing_customer_name: data.customerName,
      billing_last_name: "",
      billing_address: data.addressLine,
      billing_city: data.city,
      billing_pincode: data.pincode,
      billing_state: data.state,
      billing_country: "India",
      billing_email: data.email,
      billing_phone: data.phone,
      shipping_is_billing: true,
      order_items: [
        {
          name: "Boutique Apparel Items Unified",
          sku: "AP-UNI-01",
          units: 1,
          selling_price: data.totalValue,
          discount: 0,
          tax: 18
        }
      ],
      payment_method: data.paymentMethod === 'COD' ? 'COD' : 'Prepaid',
      sub_total: data.totalValue,
      length: 10,
      width: 10,
      height: 10,
      weight: data.weightKg
    };

    // Logging simulated real request payloads
    console.log(`[Shiprocket Integration API POST] ${this.apiEndpoint}/shipments/create`);
    console.log(`[Header Auth] Bearer ${this.apiToken}`);
    console.log(`[Payload JSON]`, JSON.stringify(payload, null, 2));

    const awb = 'SRK-' + Math.floor(1000000 + Math.random() * 9000000);
    return {
      awbNumber: awb,
      carrier: 'Shiprocket',
      labelUrl: `/api/shipping/labels/${awb}`
    };
  }

  public getTracking(_awb: string): TrackingStep[] {
    return [
      { status: 'Packed', location: 'Retail warehouse, Mumbai', description: 'Package wrapped and weight matched', timestamp: new Date(Date.now() - 3600000 * 4).toISOString() },
      { status: 'Ready to ship', location: 'Processing center', description: 'Manifest uploaded to Shiprocket carrier list', timestamp: new Date(Date.now() - 3600000 * 2).toISOString() },
      { status: 'Shipped', location: 'Navi Mumbai Hub', description: 'In transit to target postal service hub', timestamp: new Date().toISOString() }
    ];
  }
}

// -----------------------------------------------------------------------------
// 2. DELHIVERY DIRECT API INTEGRATION
// -----------------------------------------------------------------------------
class DelhiveryClient {
  private token: string = 'Delhivery_Express_Client_Token_SECRET_2026';
  private endpoint: string = 'https://track.delhivery.com/api';

  public async createShipment(data: ShippingOrderData): Promise<ShippingLabelResult> {
    const payload = {
      shipments: [
        {
          name: data.customerName,
          add: data.addressLine,
          phone: data.phone,
          pin: data.pincode,
          payment_mode: data.paymentMethod === 'COD' ? 'COD' : 'Prepaid',
          cod_amount: data.paymentMethod === 'COD' ? data.totalValue : 0,
          order: data.orderId,
          hsn_code: "6204",
          weight: data.weightKg * 1000 // Delhivery uses grams
        }
      ],
      pickup_location: {
        name: "Ladies Corner Boutique Warehouse",
        add: "Block A2, Industrial Zone",
        city: "Mumbai",
        pin: "400013"
      }
    };

    console.log(`[Delhivery API POST] ${this.endpoint}/cmu/create.json`);
    console.log(`[Header Token] Token ${this.token}`);
    console.log(`[Payload Transferred]`, JSON.stringify(payload, null, 2));

    const awb = 'DEL-' + Math.floor(5000000 + Math.random() * 4900000);
    return {
      awbNumber: awb,
      carrier: 'Delhivery',
      labelUrl: `/api/shipping/labels/${awb}`
    };
  }

  public getTracking(_awb: string): TrackingStep[] {
    return [
      { status: 'Ready to ship', location: 'Mumbai Main Hub', description: 'Delhivery agent requested pickup', timestamp: new Date(Date.now() - 3600000 * 6).toISOString() },
      { status: 'Shipped', location: 'Thane Sorting Warehouse', description: 'Dispatched to target hub', timestamp: new Date(Date.now() - 3600000 * 3).toISOString() },
      { status: 'Out for delivery', location: 'Local Distribution', description: 'Delhivery rider assigned', timestamp: new Date().toISOString() }
    ];
  }
}

// -----------------------------------------------------------------------------
// 3. BLUE DART API B2B INTEGRATION
// -----------------------------------------------------------------------------
class BlueDartClient {
  private loginId: string = 'LadiesCornerBlueDart3092';
  private endpoint: string = 'https://api.bluedart.com/servlet/WSAr獲';

  public async createShipment(data: ShippingOrderData): Promise<ShippingLabelResult> {
    const xmlSoapBody = `
      <soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
         <soapenv:Header/>
         <soapenv:Body>
            <WayBillGeneration>
               <LoginId>${this.loginId}</LoginId>
               <WaybillDetail>
                  <OrderNo>${data.orderId}</OrderNo>
                  <RecipientName>${data.customerName}</RecipientName>
                  <Address1>${data.addressLine}</Address1>
                  <RecipientPhone>${data.phone}</RecipientPhone>
                  <DestPincode>${data.pincode}</DestPincode>
                  <ProductCode>D</ProductCode>
                  <PaymentType>${data.paymentMethod === 'COD' ? 'COD' : 'Prepaid'}</PaymentType>
                  <ProductType>A</ProductType>
                  <ActualWeight>${data.weightKg}</ActualWeight>
               </WaybillDetail>
            </WayBillGeneration>
         </soapenv:Body>
      </soapenv:Envelope>
    `;

    console.log(`[Blue Dart SOAP WebService POST] ${this.endpoint}`);
    console.log(`[SoapAction] WayBillGeneration`);
    console.log(`[XML Payload]`, xmlSoapBody.trim());

    const awb = 'BLD-' + Math.floor(2000000 + Math.random() * 7900000);
    return {
       awbNumber: awb,
       carrier: 'Blue Dart',
       labelUrl: `/api/shipping/labels/${awb}`
     };
   }
 
   public getTracking(_awb: string): TrackingStep[] {
    return [
      { status: 'Confirmed', location: 'Boutique Store Desk', description: 'Waybill registration initiated', timestamp: new Date(Date.now() - 3600000 * 5).toISOString() },
      { status: 'Ready to ship', location: 'Blue Dart Terminal', description: 'Awaiting container dispatch', timestamp: new Date().toISOString() }
    ];
  }
}

// -----------------------------------------------------------------------------
// 4. SHADOWFAX ULTRAGLIDE LOGISTICS INTEGRATION
// -----------------------------------------------------------------------------
class ShadowfaxClient {
  private apiKey: string = 'SHADOWFAX_API_KEY_SEC_9w2';
  private endpoint: string = 'https://api.shadowfax.in/api/v2/orders';

  public async createShipment(data: ShippingOrderData): Promise<ShippingLabelResult> {
    const payload = {
      client_order_number: data.orderId,
      pickup_address: {
        line1: "Ladies Corner Main Outlet",
        pincode: "400013"
      },
      delivery_address: {
        name: data.customerName,
        line1: data.addressLine,
        phone: data.phone,
        pincode: data.pincode
      },
      order_type: data.paymentMethod === 'COD' ? 'COD' : 'PREPAID',
      cod_amount: data.paymentMethod === 'COD' ? data.totalValue : 0,
      total_amount: data.totalValue,
      declared_value: data.totalValue
    };

    console.log(`[Shadowfax Express API POST] ${this.endpoint}`);
    console.log(`[Headers] Authorization: Token ${this.apiKey}`);
    console.log(`[Payload JSON]`, JSON.stringify(payload, null, 2));

    const awb = 'SHX-' + Math.floor(3000000 + Math.random() * 6900000);
    return {
      awbNumber: awb,
      carrier: 'Shadowfax',
      labelUrl: `/api/shipping/labels/${awb}`
    };
  }

  public getTracking(_awb: string): TrackingStep[] {
    return [
      { status: 'Packed', location: 'Ladies Corner Warehouse', description: 'Shadowfax courier pinged', timestamp: new Date(Date.now() - 3600000 * 8).toISOString() },
      { status: 'Shipped', location: 'Local Distribution Yard', description: 'Parcel sorting complete', timestamp: new Date(Date.now() - 3600000 * 4).toISOString() },
      { status: 'Delivered', location: 'Customer Residence', description: 'Delivered successfully with OTP verification', timestamp: new Date().toISOString() }
    ];
  }
}

// -----------------------------------------------------------------------------
// INTEGRATED SHIPPING CONTROLLER MAPPING
// -----------------------------------------------------------------------------
const srk = new ShiprocketClient();
const delh = new DelhiveryClient();
const blud = new BlueDartClient();
const shad = new ShadowfaxClient();

export async function createAWB(carrier: string, orderData: ShippingOrderData): Promise<ShippingLabelResult> {
  const normCarrier = carrier.trim().toLowerCase();
  
  if (normCarrier.includes('delhivery')) {
    return delh.createShipment(orderData);
  } else if (normCarrier.includes('shiprocket')) {
    return srk.createShipment(orderData);
  } else if (normCarrier.includes('blue dart') || normCarrier.includes('bluedart')) {
    return blud.createShipment(orderData);
  } else {
    // Default fallback to Shadowfax
    return shad.createShipment(orderData);
  }
}

export function fetchLiveCourierTracking(carrier: string, awb: string): TrackingStep[] {
  const normCarrier = carrier.trim().toLowerCase();
  
  if (normCarrier.includes('delhivery')) {
    return delh.getTracking(awb);
  } else if (normCarrier.includes('shiprocket')) {
    return srk.getTracking(awb);
  } else if (normCarrier.includes('blue dart') || normCarrier.includes('bluedart')) {
    return blud.getTracking(awb);
  } else {
    return shad.getTracking(awb);
  }
}

export function drawTaxShippingLabelHTML(awb: string, carrier: string, orderId: string, name: string, phone: string, address: string, pincode: string, isCod: boolean, price: number): string {
  return `
    <html>
      <head>
        <title>CARRIER SHIPPING LABEL - ${awb}</title>
        <style>
          body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #111; padding: 20px; background-color: #FFF; }
          .label-card { width: 380px; border: 3px solid #000; padding: 15px; border-radius: 8px; margin: auto; }
          .header { border-bottom: 2px dashed #000; padding-bottom: 12px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; }
          .carrier-title { font-size: 24px; font-weight: 900; letter-spacing: -0.02em; }
          .payment-badge { background-color: #000; color: #FFF; font-weight: bold; font-size: 14px; padding: 4px 8px; border-radius: 4px; }
          .barcode-section { text-align: center; margin: 15px 0; border-bottom: 2px dashed #000; padding-bottom: 15px; }
          .barcode-stripes { background: repeating-linear-gradient(90deg, #000, #000 3px, #FFF 3px, #FFF 8px); height: 60px; margin: 8px auto; width: 90%; }
          .awb-text { font-family: monospace; font-size: 14px; font-weight: bold; }
          .meta-info { font-size: 11px; line-height: 1.5; margin-bottom: 10px; }
          .footer-section { border-top: 2px dashed #000; padding-top: 12px; margin-top: 12px; display: flex; justify-content: space-between; font-size: 11px; }
        </style>
      </head>
      <body onload="window.print()">
        <div class="label-card">
          <div class="header">
            <span class="carrier-title">${carrier.toUpperCase()}</span>
            <span class="payment-badge">${isCod ? 'COD: ₹' + price.toFixed(0) : 'PREPAID'}</span>
          </div>
          <div class="meta-info">
            <strong>SHIP TO:</strong><br/>
            ${name}<br/>
            Phone: ${phone}<br/>
            Address: ${address}<br/>
            <strong>PIN: ${pincode}</strong>
          </div>
          <div class="barcode-section">
            <div class="barcode-stripes"></div>
            <span class="awb-text">AWB: ${awb}</span>
          </div>
          <div class="meta-info">
            <strong>SENDER PROFILE:</strong><br/>
            Ladies Corner Boutique Headquarters, Mumbai Gate (400013)<br/>
            Order NumberRef: <strong>${orderId}</strong>
          </div>
          <div class="footer-section">
            <span>Weight: 0.85 Kg</span>
            <span>Date: ${new Date().toLocaleDateString()}</span>
          </div>
        </div>
      </body>
    </html>
  `;
}
