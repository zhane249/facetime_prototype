//streaming video reference from https://github.com/vanevery/p5LiveMedia/tree/master

let myVideo = null;
let otherVideo = null;
let paintLayer;
let p5lm;
let otherPaintLayer;
let otherInMain = true;
let mainVideo =null;
let smallVideo = null;

export function sketch(p, roomCode) {
  p.setup = function () {
    p.createCanvas(p.windowWidth, p.windowHeight);
    paintLayer = p.createGraphics(p.windowWidth, p.windowHeight);;
    otherPaintLayer = p.createGraphics(p.windowWidth, p.windowHeight);;
    let constraints = { audio: true, video: true };

    myVideo = p.createCapture(p.VIDEO, function (stream) {
      p5lm = new p5LiveMedia(p, "CAPTURE", stream, roomCode);
      p5lm.on("stream", gotStream);
      p5lm.on("data", gotData);
    });
    myVideo.elt.muted = true;
    p.frameRate(120);
  };

  function gotStream(stream, id) {
    otherVideo = stream;
  }

  function gotData(rawData, id) {
    let data = JSON.parse(rawData);
    if (data.action == "clear") {
      otherPaintLayer.clear();
    } else if (data.action == "draw") {
      otherPaintLayer.stroke(64, 224, 208);
      otherPaintLayer.strokeWeight(5);
      //previous positions reference https://p5js.org/reference/p5/pmouseX/
      otherPaintLayer.line(
        data.pmouseX,
        data.pmouseY,
        data.mouseX,
        data.mouseY,
      );
    }
  }
  //if in viewmode, run viewmode function in p.draw
  p.draw = function () {
//switching two cameras
p.background(0);
if(otherInMain === true && otherVideo !=null){
  mainVideo = otherVideo;
  smallVideo = myVideo;
}else{
  mainVideo = myVideo;
  smallVideo = otherVideo;
}

// //main camera
// if(mainVideo !== null){
//   p.image(mainVideo, 0, 0, p.width, p.height);
// }
// //smaller camera
// if (smallVideo !== null){
//   p.image(smallVideo, p.width - 170, 20, 150,200);
// }

//main cam
    if (mainVideo != null) {
      p.image(mainVideo, 0, 0, p.width, p.height);
    }
//small cam
    if (smallVideo != null) {
      p.image(smallVideo, p.width - 170, 20, 150, 200);
    }
//drawmode function only active
    //painting
    if (p.mouseIsPressed && p5lm && !overSmallVideo(p.mouseX, p.mouseY)) {
      paintLayer.stroke(64, 224, 208);
      paintLayer.strokeWeight(5);
      //previous positions reference https://p5js.org/reference/p5/pmouseX/
      paintLayer.line(p.pmouseX, p.pmouseY, p.mouseX, p.mouseY);

      let data = {
        action: "draw",
        pmouseX: p.pmouseX,
        pmouseY: p.pmouseY,
        mouseX: p.mouseX,
        mouseY: p.mouseY,
      };
      p5lm.send(JSON.stringify(data));
    }
    //layer OVERLAYimage
    p.image(otherPaintLayer,0, 0);
    p.image(paintLayer, 0, 0);
  };
  //ending p.draw

  //detecting small cam slot
function overSmallVideo(x,y){
  return(
    x >=p.width - 170&&
    x<= p.width - 20&&
    y>=20&&
    y <=220
  );
}
//switching slots
function switchCamera(x,y){
  if(overSmallVideo(x,y)&& otherVideo !=null){
    otherInMain = !otherInMain;
  }
}

//mouse for pc
p.mousePressed = function(){
  switchCamera(p.mouseX, p.mouseY);
};
//touch for phone
p.touchStarted = function(){
 if(p.touches.length>0){
  let x = p.touches[0].x;
  let y = p.touches[0].y;

  if(overSmallVideo(x,y)){
    switchCamera(x,y);
    return false;
  }
 }
}


  p.keyPressed = function () {
    if (p.key === " " && p5lm) {
      paintLayer.clear();
      p5lm.send(JSON.stringify({ action: "clear" }));
    }
  };
}
