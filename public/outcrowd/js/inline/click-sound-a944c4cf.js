  var audio = new Audio("/outcrowd/audio/click_min.mp3");

  const audios = {};
  document.querySelectorAll(".awards-list-item").forEach((el,index)=>{
    audios[index] = audio.cloneNode();
    el.addEventListener("mouseenter", ()=>audios[index].play());
  }
                                                        );
