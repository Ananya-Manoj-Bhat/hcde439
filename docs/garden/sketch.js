
// Store the Arduino serial port
let port;

// Store the serial writer
let writer;

// Store the initial light reading
let lightValue = 650;

// Store the initial touch reading
let touchValue = 0;

// Set the light threshold using sensor calibration
let lightThreshold = 400;

// Set the touch threshold using sensor calibration
let touchThreshold = 200;

// Set the initial flower growth
let growth = 0.3;

// Store the current LED state
let lampOn = false;

// Track whether Arduino is connected
let connected = false;

// Create the initial webpage elements
function setup() {

  // Create the garden canvas
  createCanvas(600, 400);

  // Create a line break below the canvas
  createP();

  // Create a button for connecting Arduino
  let connectButton = createButton("Connect Arduino");

  // Connect Arduino when the button is clicked
  connectButton.mousePressed(connectArduino);

  // Create a button for controlling the LED
  let lampButton = createButton("Toggle Garden Lamp");

  // Toggle the physical LED when clicked
  lampButton.mousePressed(toggleLamp);
}

// Draw the garden continuously
function draw() {

  // Determine whether the photoresistor is covered
  let night = lightValue < lightThreshold;

  // Check whether it is nighttime
  if (night) {

    // Draw a dark blue nighttime sky
    background(30, 45, 75);

    // Remove shape outlines
    noStroke();

    // Set the moon color
    fill(235, 235, 220);

    // Draw the moon
    circle(510, 75, 65);

    // Set the sky color
    fill(30, 45, 75);

    // Overlap the moon to create a crescent
    circle(530, 60, 60);

    // Set the star color
    fill(255);

    // Draw five stars
    circle(70, 60, 4);
    // Draw the second star
    circle(150, 100, 4);
    // Draw the third star
    circle(260, 50, 4);
    // Draw the fourth star
    circle(400, 110, 4);
    // Draw the fifth star
    circle(330, 80, 4);

  } else {

    // Draw a light blue daytime sky
    background(195, 225, 240);

    // Remove shape outlines
    noStroke();

    // Set the sun color
    fill(255, 210, 80);

    // Draw the sun
    circle(510, 75, 70);
  }

  // Set the grass color
  fill(110, 160, 100);

  // Draw the ground
  rect(0, 320, width, 80);

  // Check whether the coin is being touched
  if (touchValue > touchThreshold) {

    // Increase growth while limiting its maximum to one
    growth = min(growth + 0.003, 1);

    // Set the water droplet color
    fill(80, 170, 255);

    // Draw water droplets near the flower
    ellipse(250, 170, 8, 15);

    // Draw another water droplet
    ellipse(350, 150, 8, 15);
  }

  // Convert growth into the flower stem height
  let stemHeight = growth * 200;

  // Calculate the flower's vertical position
  let flowerY = 340 - stemHeight;

  // Set the stem color
  stroke(45, 115, 65);

  // Set the stem thickness
  strokeWeight(7);

  // Draw the flower stem
  line(300, 340, 300, flowerY);

  // Remove outlines from the leaves
  noStroke();

  // Set the leaf color
  fill(65, 140, 75);

  // Draw the left leaf
  ellipse(275, 310, 55, 20);

  // Draw the right leaf
  ellipse(325, 290, 55, 20);

  // Save the current drawing coordinates
  push();

  // Move the origin to the flower center
  translate(300, flowerY);

  // Scale the flower according to its growth
  scale(growth);

  // Repeat eight times to draw eight petals
  for (let i = 0; i < 8; i++) {

    // Rotate by one eighth of a full circle
    rotate(TWO_PI / 8);

    // Set the petal color
    fill(235, 145, 175);

    // Draw one flower petal
    ellipse(40, 0, 60, 35);
  }

  // Set the flower center color
  fill(255, 205, 65);

  // Draw the flower center
  circle(0, 0, 45);

  // Restore the original drawing coordinates
  pop();

  // Draw a glow when the lamp is on
  if (lampOn) {

    // Set a transparent yellow glow
    fill(255, 220, 80, 80);

    // Draw the glow around the garden lamp
    circle(510, 240, 110);
  }

  // Set the lamp pole color
  stroke(80);

  // Set the lamp pole thickness
  strokeWeight(6);

  // Draw the lamp pole
  line(510, 340, 510, 240);

  // Remove outlines
  noStroke();

  // Change the lamp color based on its state
  fill(lampOn ? "yellow" : "gray");

  // Draw the lamp shade
  quad(490, 250, 500, 225, 520, 225, 530, 250);

  // Set the information panel color
  fill(255, 255, 255, 220);

  // Draw the information panel
  rect(15, 15, 195, 105, 10);

  // Set the text color
  fill(40);

  // Set the text size
  textSize(14);

  // Display the current light reading
  text("Light: " + lightValue, 25, 35);

  // Display the current touch reading
  text("Touch: " + touchValue, 25, 55);

  // Convert growth into a percentage
  text("Growth: " + round(growth * 100) + "%", 25, 75);

  // Display the Arduino connection status
  text(connected ? "Arduino connected" : "Not connected", 25, 95);
}

// Establish a WebSerial connection
async function connectArduino() {

  // Avoid opening a second connection
  if (connected) return;

  // Attempt to connect to the Arduino
  try {

    // Ask the user to select a serial device
    port = await navigator.serial.requestPort();

    // Open the port using the Arduino baud rate
    await port.open({ baudRate: 9600 });

    // Create a writer for sending LED commands
    writer = port.writable.getWriter();

    // Update the connection status
    connected = true;

    // Begin reading incoming sensor data
    readSerial();

  } catch (error) {

    // Display connection errors in the console
    console.error(error);
  }
}

// Continuously read Arduino sensor data
async function readSerial() {

  // Create a reader for incoming serial data
  const reader = port.readable.getReader();

  // Create a decoder to convert bytes into text
  const decoder = new TextDecoder();

  // Store incomplete incoming messages
  let buffer = "";

  // Attempt to read incoming data
  try {

    // Continue reading while connected
    while (connected) {

      // Read the next incoming serial message
      const { value, done } = await reader.read();

      // Stop reading if the serial stream closes
      if (done) break;

      // Add the decoded message to the buffer
      buffer += decoder.decode(value, { stream: true });

      // Separate complete messages using newline characters
      let lines = buffer.split("\n");

      // Save the final incomplete message
      buffer = lines.pop();

      // Process every complete message
      for (let line of lines) {

        // Separate the two comma-separated sensor values
        let values = line.trim().split(",");

        // Check that the message contains two readings
        if (values.length === 2) {

          // Convert the first reading into a number
          let light = Number(values[0]);

          // Convert the second reading into a number
          let touch = Number(values[1]);

          // Check that both readings are valid
          if (Number.isFinite(light) && Number.isFinite(touch) && light >= 0 && light <= 1023 && touch >= 0) {

            // Update the photoresistor reading
            lightValue = light;

            // Update the capacitive touch reading
            touchValue = touch;
          }
        }
      }
    }

  } catch (error) {

    // Display serial reading errors
    console.error(error);

  } finally {

    // Mark the Arduino as disconnected
    connected = false;

    // Release the serial reader
    reader.releaseLock();
  }
}

// Control the physical LED from the webpage
async function toggleLamp() {

  // Prevent commands when Arduino is disconnected
  if (!connected || !writer) return;

  // Calculate the next lamp state
  let nextState = !lampOn;

  // Select the Arduino command for that state
  let command = nextState ? "1" : "0";

  // Create an encoder to convert text into bytes
  let encoder = new TextEncoder();

  // Attempt to send the command
  try {

    // Send the command to the Arduino
    await writer.write(encoder.encode(command));

    // Update the virtual lamp state
    lampOn = nextState;

  } catch (error) {

    // Display serial writing errors
    console.error(error);
  }
}
