import {content} from './original';
import {photosynthesisExtra} from './processes/photosynthesis';

// 资料题号与站内自编题使用不同编号。两个索引独立保留，避免互相覆盖。
const practice=[
  ['p01','p11','p10','p05','p10','p02','p09','p06','p07','p14'],
  ['r10','r02','r07','r04','r11'],
  ['i02','i20','i01','r09','i08']
];
const topics=['photosynthesis','respiration','integrated'];
const respirationSteps=[1,3,4,5,4];
const clarifications:Record<string,string>={
  '0-1':'希尔反应表明离体叶绿体可以在没有 CO₂ 参与的条件下放氧。利用同位素标记可追踪并确认释放的 O₂ 来自水。',
  '0-3':'H⁺ 梯度与 ATP 合酶。CF₀ 的膜接触面富含疏水性残基，参与 H⁺ 跨膜转运。CF₁ 催化合成 ATP。',
  '1-3':'发酵时酵母可产生乙醇和 CO₂，乳酸发酵则生成乳酸。两条途径都把 NADH 氧化为 NAD⁺，让糖酵解能够继续。',
  '1-4':'糖酵解等反应产生 NADH，呼吸链氧化 NADH。光反应形成的 NADPH 为碳反应提供还原力。',
  '2-1':'以整株为测量对象时，光补偿点处总光合速率等于呼吸速率。叶肉细胞还要补偿非光合组织的消耗。继续增强光照，光合速率趋于稳定时达到光饱和。'
};
export const examMap={
  title:content.photosynthesis.exam.title,
  source:photosynthesisExtra.source,
  help:'资料涵盖三个专题、二十二道题。题号按原资料标注，可回看对应分镜，也可用站内练习检验理解。',
  groups:content.photosynthesis.exam.points.map(({code,name,range,items},group)=>({
    code,name,range,topic:topics[group],
    rows:items.map((item,i)=>{
      const step=group===1?respirationSteps[i]:item.step;
      const topic=group===1?'respiration':'photosynthesis';
      const question=practice[group][i];
      return {
        ...item,step,question,
        text:clarifications[group+'-'+i]??item.text,
        review:step?'/processes/'+topic+'?step='+step+'#stage':undefined,
        exercise:'/exam?mode=topic&topic='+({p:'photosynthesis',i:'integrated',r:'respiration'}[question[0]])+'&q='+question
      }
    })
  }))
};
