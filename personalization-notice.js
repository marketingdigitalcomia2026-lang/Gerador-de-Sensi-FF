// Mantém a mensagem de transparência desacoplada do motor de cálculo.
const resultTarget=document.querySelector('#result');
new MutationObserver(()=>{
  const recommendation=resultTarget.querySelector('.recommendation');
  const brand=document.querySelector('#brand').value;
  const model=document.querySelector('#model').value;
  const player=document.querySelector('#player').value;
  if(!recommendation||recommendation.querySelector('.personalized-note')||!brand||!model)return;
  const note=document.createElement('p');
  note.className='personalized-note';
  const specs=document.querySelector('#device-preview').textContent.trim();
  note.textContent=`Configuração personalizada para ${model}: calculada com base em ${specs} e no estilo de jogo ${player}.`;
  recommendation.prepend(note);
}).observe(resultTarget,{childList:true,subtree:true});
