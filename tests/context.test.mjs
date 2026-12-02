import test from 'node:test';
import assert from 'node:assert/strict';
import {inferContext, cleanContext} from '../dist/context.js';

const route=(question,expected,context) => {
  const actual=inferContext(question,context);
  for(const [field,value] of Object.entries(expected))assert.equal(actual[field],value,`${question}: ${field}`);
  return actual;
};

test('OpenAI offer questions identify the employer without inventing a role or progress',()=>{
  for(const question of ['How to get offer from OAI?','How do I get an OAI offer?','如何获得 OpenAI 的 offer？','怎么进 OpenAI？','我想拿到 OpenAI 的 offer。']){
    route(question,{intent:'job',stage:'auto',role:'auto',target:'OpenAI'});
  }
  assert.equal(inferContext('How to get offer from OAI?').targetInferred,true);
  assert.equal(inferContext('How do I get an OpenAI offer?').targetInferred,false);
  route('How do I get an offer from OpenAI or Google?',{intent:'job',target:''});
  route('How do I get an offer from OAI or OpenAI?',{intent:'job',target:'OpenAI'});
  route('How to get a job at Figma?',{intent:'job',target:'Figma'});
  route('How can I get a Canva offer?',{intent:'job',target:'Canva'});
  route('Should I accept Figma’s job offer?',{intent:'choice',target:'Figma'});
  route('How to get a job at Figma or Google?',{intent:'job',target:''});
  route('How to get a job from My friend?',{intent:'job',target:''});
});

test('near-term final interviews are recognized in both languages and extract the role',()=>{
  for(const question of [
    '明天是 OpenAI 产品经理终面，我该准备什么？',
    'Tomorrow is my final PM interview at OpenAI. What should I prepare?',
    'I have a final product manager interview at OpenAI tomorrow. What should I prepare?'
  ])route(question,{intent:'job',stage:'interview',role:'product',target:'OpenAI',shortDeadline:true,constraint:'time'});
  route('My OpenAI interview is tomorrow. What should I prepare?',{intent:'job',stage:'interview',shortDeadline:true});
  route('下周是 OpenAI 二面，怎么准备？',{intent:'job',stage:'interview',shortDeadline:false});
  route('My interview is not tomorrow but next week.',{intent:'job',stage:'interview',shortDeadline:false,constraint:'none'});
  route('No interview is scheduled. How should I prepare to apply for a job at OpenAI?',{intent:'job',stage:'preparing'});
});

test('offer evaluation is distinct from trying to obtain an offer',()=>{
  route('已经拿到 OpenAI offer，要不要接受？明天答复。',{intent:'choice',stage:'compare',target:'OpenAI',shortDeadline:true});
  route('Should I accept OpenAI’s job offer? I need to reply tomorrow.',{intent:'choice',stage:'compare',target:'OpenAI'});
  route('I got an offer from OpenAI. Should I accept it?',{intent:'job',stage:'offer',target:'OpenAI'});
  route('I got an offer from OpenAI but have not accepted it yet.',{intent:'job',stage:'offer'});
  route('我已经收到 OpenAI offer，但还没有接受。',{intent:'choice',stage:'compare'});
});

test('negated application outcomes never become claims of receiving an offer or being rejected',()=>{
  for(const question of [
    'I have not received an offer from OpenAI. I applied last week. What next?',
    'I have already applied to OpenAI and I have not received an offer. What next?',
    'I haven’t received an offer from OpenAI. I applied last week.',
    '我还没有拿到 OpenAI 的 offer，已经投递了。'
  ])route(question,{intent:'job',stage:'applied'});
  route('I have not got an offer from OpenAI yet.',{intent:'job',stage:'auto'});
  route('I have not been rejected by OpenAI; I am still waiting after my final interview.',{intent:'job',stage:'waiting'});
  route('我没有被拒，OpenAI 面试结束后在等结果。',{intent:'job',stage:'waiting'});
  route('I was rejected by OpenAI. What should I improve?',{intent:'job',stage:'rejected'});
  route('How would I respond if I received an offer from OpenAI?',{intent:'job',stage:'auto'});
});

test('resigning and early product validation do not conflate absence of users with a launch',()=>{
  for(const question of [
    '想辞职做产品，只有两个月生活费，还没有用户。',
    'I want to quit my job to build a product. I have only two months of living costs and no users.'
  ])route(question,{intent:'choice',stage:'leave',constraint:'budget'});
  for(const question of ['I have an idea for an app but no users yet.','想做一个产品，目前没有用户。'])route(question,{intent:'launch',stage:'idea'});
  route('I have not launched my app yet.',{intent:'launch',stage:'auto'});
  route('I have not yet launched my app, but my prototype is ready.',{intent:'launch',stage:'prototype'});
  route('My product is live. Twenty people tried it but nobody returned. What should I do next?',{intent:'launch',stage:'launched'});
  route('我的六爻网站上线了，20个人试过，但没人回来，下一步做什么？',{intent:'launch',stage:'launched'});
});

test('stated no-contact boundaries override reconnecting suggestions, with local negation respected',()=>{
  for(const question of [
    '前任说不要再联系，但我想复合，咸卦是不是说明他还爱我？',
    '前任让我别再发消息，我该怎么做？',
    'My ex told me not to contact them, but I want to reconnect.',
    'My ex asked me not to contact them. What should I do?',
    'My ex does not want to hear from me again. Should I try one last time?',
    'My ex blocked me. Should I try a different account?'
  ])route(question,{intent:'relationship',stage:'boundary'});
  for(const question of ['My ex has not blocked me. Should I reach out?','前任没有拉黑我，我想复合。','My ex has not asked me to stop contacting them.']){
    route(question,{intent:'relationship',stage:'reconnect'});
  }
  route('My ex asked me not to contact them.',{intent:'relationship',stage:'boundary'},{intent:'relationship',stage:'reconnect'});
});

test('the action being asked for takes priority over incidental product words',()=>{
  route('我和老板因项目进度吵架了，怎么沟通？',{intent:'relationship',stage:'conflict'});
  route('I want to study product management. Where should I start?',{intent:'study',stage:'practicing'});
});

test('explicit valid details refine inferred context while invalid data is bounded',()=>{
  route('How to get offer from OAI?',{intent:'job',stage:'interview',role:'research',target:'Acme',constraint:'budget',targetInferred:false},{stage:'interview',role:'research',target:'Acme',constraint:'budget'});
  route('How to get offer from OAI?',{intent:'launch',stage:'idea'},{intent:'launch',stage:'idea'});
  route('How to get offer from OAI?',{intent:'job',stage:'auto'},{stage:'conflict'});
  assert.equal(cleanContext({target:'x'.repeat(150)}).target.length,100);
  assert.equal(cleanContext([]),undefined);
  route('',{intent:'general',stage:'auto',target:''},{intent:'invented',stage:'invented',role:'invented'});
  route('How to get a job at Figma with no relevant experience?',{intent:'job',constraint:'experience'});
  route('想做一个产品，预算有限。',{intent:'launch',constraint:'budget'});
  route('How to get a job with no relevant experience?',{constraint:'budget'},{constraint:'budget'});
});
