export function setupFeatures(root){
  const find=selector=>root.querySelector(selector)
  const detail=find('#feature-detail')
  const interest=find('#interest')
  const form=find('#demo')
  const confirmation=find('#confirmation')
  for(const panel of [detail,interest]){
    panel.querySelector('.dismiss').onclick=()=>panel.close()
    panel.onclick=e=>{if(e.target===panel)panel.close()}
  }
  for(const card of root.querySelectorAll('.feature')){
    card.onclick=()=>{
      for(const [from,to] of [['small','small'],['strong','h2']]){
        detail.querySelector(to).textContent=card.querySelector(from).textContent
      }
      detail.querySelector('img').src=card.querySelector('img').src
      detail.querySelector('p').textContent=card.dataset.copy
      detail.showModal()
    }
  }
  for(const button of root.querySelectorAll('[data-interest]')){
    button.onclick=()=>{
      if(detail.open)detail.close()
      find('#preference').value=find('#finish').textContent
      interest.showModal()
    }
  }
  // Native constraint validation runs before submit. Never serialize these fields.
  form.onsubmit=e=>{
    e.preventDefault()
    form.reset()
    form.hidden=true
    confirmation.hidden=false
    find('#interest-title').textContent='Demo complete'
    find('#done').focus()
  }
  find('#done').onclick=()=>interest.close()
  interest.onclose=()=>{
    form.reset()
    form.hidden=false
    confirmation.hidden=true
    find('#interest-title').textContent='Register interest'
  }
}
