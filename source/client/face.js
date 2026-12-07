//streaming video reference from https://github.com/vanevery/p5LiveMedia/tree/master

import paw1 from "./images/pawprint1.png";
import paw2 from "./images/pawprint2.png";
import paw3 from "./images/pawprint3.png";
import paw4 from "./images/pawprint4.png";
import paw5 from "./images/pawprint5.png";
import paw6 from "./images/pawprint6.png";
import paw7 from "./images/pawprint7.png";

let myVideo = null;
let otherVideo = null;
let paintLayer;
let p5lm;
let otherPaintLayer;
let otherInMain = true;
let mainVideo = null;
let smallVideo = null;
let stage = 2;
let hasDrawing = false;
let greenPaw;
let doneButton;
let deleteButton;
//paint color blobs
let blueButton;
let redButton;
let yellowButton;
let currentColor = "#40E0D0";

//paw anim
let pawprints = [];
let pawImages = [paw1, paw2, paw3, paw4, paw5, paw6, paw7];
let pawFrame = 0;
let pawTimer = 0;
let pawInterval = 500;

//other drawing status
let otherIsDrawing = false;

export function sketch(p, roomCode) {
  //   p.preload = function(){
  //  for (let i = 1; i<7; i++){
  //   pawprints.push(
  //     p.loadImage("./images/pawprint" +i+".png")
  //   )
  //  }
  //   }
  p.setup = function () {
    // p.createCanvas(window.visualViewport.width, window.visualViewport.height);
    //     let canvas = p.createCanvas(1, 1);
    // canvas.id("callCanvas");

    // p.resizeCanvas(
    //   canvas.elt.clientWidth,
    //   canvas.elt.clientHeight
    // );
    let app = document.getElementById("app");

    p.createCanvas(app.clientWidth, app.clientHeight);

    console.log("Canvas size:", p.width, p.height);
    pawprints = [];
    stage = 2;
    otherInMain = true;
    otherIsDrawing = false;
    hasDrawing = false;
    otherVideo = null;

    for (let i = 0; i < pawImages.length; i++) {
      pawprints.push(p.loadImage(pawImages[i]));
    }
    paintLayer = p.createGraphics(p.width, p.height);
    otherPaintLayer = p.createGraphics(p.width, p.height);

    let constraints = { audio: true, video: true };

    myVideo = p.createCapture(constraints, function (stream) {
      p5lm = new p5LiveMedia(p, "CAPTURE", stream, roomCode);
      p5lm.on("stream", gotStream);
      p5lm.on("data", gotData);
    });
    myVideo.elt.muted = true;
    myVideo.elt.playsInline = true;
    myVideo.elt.autoplay = true;
    myVideo.elt.setAttribute("playsinline", "");

    myVideo.elt.addEventListener("loadedmetadata", function () {
      myVideo.elt.play().catch(function (error) {
        console.log("Local playback error:", error);
      });
    });
    myVideo.hide();
    p.frameRate(30);

    //greenpaw
    greenPaw = p.createButton("");
    greenPaw.class("greenPaw");
    greenPaw.attribute("aria-label", "Start Drawing");

    greenPaw.mousePressed(function () {
      if ((stage == 2 || stage == 4) && otherVideo != null && p5lm) {
        stage = 3;
        otherInMain = true;
        console.log("Sending drawingStart");

        p5lm.send(
          JSON.stringify({
            action: "drawingStart",
          }),
        );
        greenPaw.hide();
        doneButton.show();
      }
    });

    //done drawing
    doneButton = p.createButton("Done");
    doneButton.class("doneButton");
    doneButton.hide();
    doneButton.mousePressed(function () {
      if (hasDrawing == true) {
        stage = 4;
      } else {
        stage = 2;
      }
      if (p5lm) {
        p5lm.send(
          JSON.stringify({
            action: "drawingEnd",
          }),
        );
      }
      doneButton.hide();
      if (otherIsDrawing == false) {
        greenPaw.show();
      }
    });

    //delete drawings
    deleteButton = p.createButton("");
    deleteButton.attribute("aria-label", "Clear Drawings");
    deleteButton.class("deleteButton");
    deleteButton.hide();

    deleteButton.mousePressed(function () {
      paintLayer.clear();
      hasDrawing = false;
      if (p5lm) {
        p5lm.send(
          JSON.stringify({
            action: "clear",
          }),
        );
      }
      deleteButton.hide();
      if (stage == 4) {
        stage = 2;
      }
    });

    //blue paint
    blueButton = p.createButton("");
    blueButton.class("blueButton");
    blueButton.hide();

    blueButton.mousePressed(function () {
      currentColor = "#5a8cf8";
    });

    //red paint
    redButton = p.createButton("");
    redButton.class("redButton");
    redButton.hide();

    redButton.mousePressed(function () {
      currentColor = "#E85D5D";
    });

    //yellow paint
    yellowButton = p.createButton("");
    yellowButton.class("yellowButton");
    yellowButton.hide();

    yellowButton.mousePressed(function () {
      currentColor = "#F5D547";
    });
  };
//troubleshooting black screen
  function gotStream(stream, id) {
    otherVideo = stream;

    otherVideo.elt.muted = false;
    otherVideo.elt.volume = 1;
    otherVideo.elt.playsInline = true;
    otherVideo.elt.autoplay = true;

    otherVideo.hide();

    otherVideo.elt.play().catch(function (error) {
      console.log("Video playback error:", error);
    });

    console.log("other device connected", id);
  }

  function gotData(rawData, id) {
    let data = JSON.parse(rawData);
    console.log("received data:", data);
    if (data.action == "clear") {
      otherPaintLayer.clear();
    } else if (data.action == "draw") {
      otherPaintLayer.stroke(data.color);
      otherPaintLayer.strokeWeight(7);
      //previous positions reference https://p5js.org/reference/p5/pmouseX/
      otherPaintLayer.line(
        data.pmouseX,
        data.pmouseY,
        data.mouseX,
        data.mouseY,
      );
    } else if (data.action == "drawingStart") {
      otherIsDrawing = true;
      otherInMain = false;

      pawFrame = 0;
      pawTimer = p.millis();
      greenPaw.hide();
    } else if (data.action == "drawingEnd") {
      otherIsDrawing = false;
      if (stage == 2 || stage == 4) {
        greenPaw.show();
      }
    }
  }
  //if in viewmode, run viewmode function in p.draw
  p.draw = function () {
    //switching two cameras
    p.background(0);
    if (stage == 2 || stage == 4) {
      viewMode();
    } else if (stage == 3) {
      drawMode();
    }
    pawAnimation();

    //color button only stage 3
    if (stage == 3) {
      blueButton.show();
      redButton.show();
      yellowButton.show();
    } else {
      blueButton.hide();
      redButton.hide();
      yellowButton.hide();
    }
    //delete button and paw positioning
    if (stage == 3 && hasDrawing == true) {
      deleteButton.show();

      deleteButton.style("left", "auto");
      deleteButton.style("right", "15px");
      deleteButton.style("top", "20px");
      deleteButton.style("bottom", "auto");

      deleteButton.style("width", "65px");
      deleteButton.style("height", "65px");
      deleteButton.style("transform", "none");
    } else if (stage == 4 && hasDrawing == true) {
      deleteButton.show();

      deleteButton.style("left", "70%");
      deleteButton.style("right", "auto");
      deleteButton.style("top", "auto");
      deleteButton.style("bottom", "30px");

      deleteButton.style("width", "160px");
      deleteButton.style("height", "160px");
      deleteButton.style("transform", "translateX(-50%)");

      greenPaw.style("left", "30%");
    } else {
      deleteButton.hide();
      greenPaw.style("left", "50%");
    }
  };
  
  //camera troubleshooting
  function cameraCover(video, x, y, w, h) {
    if (video == null) {
      return;
    }

    p.image(video, x, y, w, h);
  }
  function viewMode() {
    //switcharoo
    if (otherInMain === true && otherVideo != null) {
      mainVideo = otherVideo;
      smallVideo = myVideo;
    } else {
      mainVideo = myVideo;
      smallVideo = otherVideo;
    }
    //main camera
    if (mainVideo !== null) {
      cameraCover(mainVideo, 0, 0, p.width, p.height);
    }
    if (mainVideo == otherVideo && otherVideo != null) {
      p.image(paintLayer, 0, 0);
    } else {
      p.image(otherPaintLayer, 0, 0);
    }
    //smaller camera
    if (smallVideo !== null) {
      cameraCover(smallVideo, p.width - 110, 20, 90, 195);
    }
  }
  function drawMode() {
    if (otherVideo != null) {
      cameraCover(otherVideo, 0, 0, p.width, p.height);
    }

    //painting
    if (
      p.mouseIsPressed &&
      p5lm &&
      otherVideo != null &&
      p.mouseY < p.height - 140 &&
      p.mouseY > 110
    ) {
      paintLayer.stroke(currentColor);
      paintLayer.strokeWeight(7);
      //previous positions reference https://p5js.org/reference/p5/pmouseX/
      paintLayer.line(p.pmouseX, p.pmouseY, p.mouseX, p.mouseY);
      hasDrawing = true;
      // deleteButton.show();
      let data = {
        action: "draw",
        pmouseX: p.pmouseX,
        pmouseY: p.pmouseY,
        mouseX: p.mouseX,
        mouseY: p.mouseY,
        color: currentColor,
      };
      p5lm.send(JSON.stringify(data));
    }
    //display
    p.image(paintLayer, 0, 0);
  }
  //animation paw indicator
  function pawAnimation() {
    if (otherIsDrawing == true && pawprints.length == 7) {
      if (p.millis() - pawTimer >= pawInterval) {
        pawFrame = pawFrame + 1;

        if (pawFrame >= pawprints.length) {
          pawFrame = 0;
        }

        pawTimer = p.millis();
      }

      if (pawprints[pawFrame].width <= 1) {
        return;
      }

      p.image(pawprints[pawFrame], 0, 15, p.width, p.width * 0.4);
    }
  }

  //detecting small cam slot
  function overSmallVideo(x, y) {
    return x >= p.width - 110 && x <= p.width - 20 && y >= 20 && y <= 215;
  }
  //switching slots
  function switchCamera(x, y) {
    if ((stage == 2 || stage == 4) && otherIsDrawing == false) {
      if (overSmallVideo(x, y) && otherVideo != null) {
        otherInMain = !otherInMain;
      }
    }
  }

  //mouse for pc
  p.mousePressed = function () {
    switchCamera(p.mouseX, p.mouseY);
  };
  //touch for phone
  p.touchStarted = function () {
    if ((stage == 2 || stage == 4) && p.touches.length > 0) {
      let x = p.touches[0].x;
      let y = p.touches[0].y;

      if (overSmallVideo(x, y)) {
        switchCamera(x, y);
        return false;
      }
    }
  };

  p.keyPressed = function () {
    if (p.key === " " && p5lm) {
      paintLayer.clear();
      p5lm.send(JSON.stringify({ action: "clear" }));
    }
  };

  p.disconnect = function () {
    if (p5lm && p5lm.simplepeers) {
      for (let i = 0; i < p5lm.simplepeers.length; i++) {
        if (p5lm.simplepeers[i] != null) {
          p5lm.simplepeers[i].simplepeer.destroy();
        }
      }
    }

    if (myVideo && myVideo.elt.srcObject) {
      let tracks = myVideo.elt.srcObject.getTracks();

      for (let i = 0; i < tracks.length; i++) {
        tracks[i].stop();
      }
    }

    myVideo = null;
    otherVideo = null;
    p5lm = null;
  };
}
