const {test}=require('node:test');
const assert=require('node:assert/strict');
const content=require('../notification-content');
const flight=require('../flight-tracking');
const inbox=require('../agent-inbox-client');

const booking={id:'b1',reference:'PET-202612-099',status:'CONFIRMED',testMode:true,
  paymentMethod:'PAY_TO_DRIVER_CASH',paymentStatus:'UNPAID',serviceType:'ONE_WAY',
  pickupAddress:'Salzburg Airport',dropoffAddress:'Old Town Salzburg',
  pickupDateTime:'2026-12-25T10:00:00',pickupAtUtc:'2026-12-25T09:00:00Z',
  flightArrivalDateTime:'2026-12-25T09:20:00',flightNumber:'OS 915',vehicleCategory:'E_CLASS',
  passengerCount:2,largeLuggageCount:1,cabinBagsCount:1,pricing:{grossTotal:42.75,discountAmount:2.25},
  customer:{fullName:'Zoë García',email:'test@example.com',phoneNumber:'+43 660 000 0000',preferredLanguage:'en'}};

test('customer and owner templates contain confirmed fare, operational actions and safe escaped content',()=>{
  const board='https://example.com/api/owner/welcome-board/PET-202612-099?expires=1800000000&token='+ 'a'.repeat(64);
  const customer=content.buildCustomerEmail(booking);
  const owner=content.buildOwnerAlert({...booking,specialRequests:'<script>alert(1)</script>'},board);
  assert.match(customer.subject,/confirmed/i);
  assert.match(customer.text,/Cash due to driver/);
  assert.match(customer.text,/€42\.75/);
  assert.doesNotMatch(customer.text,/Pending owner/i);
  assert.match(owner.html,/Open meeting board/);
  assert.match(owner.html,/Navigate to pickup/);
  assert.match(owner.html,/Track flight/);
  assert.match(owner.html,/&#39;|&lt;script&gt;/);
  assert.doesNotMatch(owner.html,/<script>alert/);
  assert.match(owner.whatsAppText,/CONTROLLED TEST/);
  assert.match(owner.whatsAppText,/flightradar24\.com\/data\/flights\/os915/);
  assert.equal(owner.recipientEmail,'info@petranstaxisalzburg.com');
  assert.match(owner.html,/name="viewport"/);
  assert.doesNotMatch(owner.html,/width:38%|max-width:620px/);
  assert.match(owner.html,/display:block;padding:15px 12px/);
  const german=content.buildCustomerEmail({...booking,customer:{...booking.customer,preferredLanguage:'de'}});
  assert.match(german.subject,/bestätigt/i);
  assert.match(german.text,/Barzahlung beim Fahrer/);
});

test('flight shortcut rejects invalid identifiers and does not invent live arrival data',()=>{
  assert.equal(flight.normalizeFlightNumber(' os-915 '),'OS915');
  assert.equal(flight.flightTrackingUrl('OS 915'),'https://www.flightradar24.com/data/flights/os915');
  for(const value of ['','1234','<script>','LH','OS 915/2027'])assert.equal(flight.flightTrackingUrl(value),null);
});

test('Agent Inbox uses documented authenticated contract and distinguishes stored, delivered and unknown outcomes',async()=>{
  const prior={url:process.env.AGENT_INBOX_URL,key:process.env.AGENT_INBOX_API_KEY,fetch:global.fetch};
  try{
    process.env.AGENT_INBOX_URL='https://inbox.example.test';
    process.env.AGENT_INBOX_API_KEY='x'.repeat(40);
    const requests=[];
    global.fetch=async(url,options)=>{requests.push({url:String(url),options});return {ok:true,status:200,json:async()=>({ok:true,id:'123e4567-e89b-42d3-a456-426614174000',delivered:true})};};
    assert.deepEqual(await inbox.send({title:'New booking',message:'Reference PET-202612-099'}),
      {outcome:'ACCEPTED',id:'123e4567-e89b-42d3-a456-426614174000'});
    assert.equal(requests[0].url,'https://inbox.example.test/notify');
    assert.equal(requests[0].options.headers['X-API-Key'],process.env.AGENT_INBOX_API_KEY);
    assert.equal(JSON.parse(requests[0].options.body).needs_reply,false);
    global.fetch=async()=>({ok:true,status:200,json:async()=>({ok:true,id:'123e4567-e89b-42d3-a456-426614174000',delivered:false})});
    assert.equal((await inbox.send({title:'New booking',message:'Reference'})).outcome,'STORED_NOT_DELIVERED');
    global.fetch=async()=>{throw Error('timeout');};
    assert.equal((await inbox.send({title:'New booking',message:'Reference'})).outcome,'UNKNOWN');
    global.fetch=async()=>({ok:false,status:429,json:async()=>({ok:false})});
    assert.equal((await inbox.send({title:'New booking',message:'Reference'})).outcome,'REJECTED');
  }finally{
    if(prior.url===undefined)delete process.env.AGENT_INBOX_URL;else process.env.AGENT_INBOX_URL=prior.url;
    if(prior.key===undefined)delete process.env.AGENT_INBOX_API_KEY;else process.env.AGENT_INBOX_API_KEY=prior.key;
    global.fetch=prior.fetch;
  }
});

test('embedded serverless Agent Inbox sends only to the configured internal creator',async()=>{
  const prior={url:process.env.AGENT_INBOX_URL,key:process.env.WHATSAPP_API_KEY,
    user:process.env.WHATSAPP_USER_ID,fetch:global.fetch};
  try{
    delete process.env.AGENT_INBOX_URL;
    process.env.WHATSAPP_API_KEY='test-agent-credential';
    process.env.WHATSAPP_USER_ID='12345';
    let captured;
    global.fetch=async(url,options)=>{
      captured={url,options};
      return {ok:true,status:200,json:async()=>({messages:[{id:'wamid.test'}]})};
    };
    assert.deepEqual(await inbox.send({title:'New booking',message:'PET-202612-099'}),
      {outcome:'ACCEPTED',id:'wamid.test'});
    assert.equal(captured.url,'https://api.whatsapp.com/agent/v1/messages');
    assert.equal(captured.options.headers.Authorization,'Bearer test-agent-credential');
    assert.equal(JSON.parse(captured.options.body).to,'user:12345');
    process.env.WHATSAPP_USER_ID='+436601640064';
    assert.equal((await inbox.send({title:'New booking',message:'Ref'})).outcome,'NOT_CONFIGURED');
    process.env.WHATSAPP_USER_ID='12345';
    global.fetch=async()=>{throw Error('unknown');};
    assert.equal((await inbox.send({title:'New booking',message:'Ref'})).outcome,'UNKNOWN');
  }finally{
    if(prior.url===undefined)delete process.env.AGENT_INBOX_URL;else process.env.AGENT_INBOX_URL=prior.url;
    if(prior.key===undefined)delete process.env.WHATSAPP_API_KEY;else process.env.WHATSAPP_API_KEY=prior.key;
    if(prior.user===undefined)delete process.env.WHATSAPP_USER_ID;else process.env.WHATSAPP_USER_ID=prior.user;
    global.fetch=prior.fetch;
  }
});
