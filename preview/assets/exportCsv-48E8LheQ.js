import{c as l}from"./index-ClgnOxSs.js";/**
 * @license lucide-react v0.446.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const m=l("ChevronDown",[["path",{d:"m6 9 6 6 6-6",key:"qrunsl"}]]);function u(n,c,d){const r=e=>{const o=e==null?"":String(e);return/[",\n]/.test(o)?`"${o.replace(/"/g,'""')}"`:o},a=[c.map(e=>r(e.label)).join(","),...d.map(e=>c.map(o=>r(e[o.key])).join(","))],i=new Blob([`\uFEFF${a.join(`\r
`)}`],{type:"text/csv;charset=utf-8;"}),s=URL.createObjectURL(i),t=document.createElement("a");t.href=s,t.download=n.endsWith(".csv")?n:`${n}.csv`,document.body.appendChild(t),t.click(),document.body.removeChild(t),URL.revokeObjectURL(s)}export{m as C,u as e};
