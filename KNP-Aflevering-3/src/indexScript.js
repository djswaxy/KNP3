const inputId = document.getElementById('inputId');
const inputDate = document.getElementById('inputDate');
const inputTime = document.getElementById('inputTime');
const inputPlaceName = document.getElementById('inputPlaceName');
const inputLatitude = document.getElementById('inputLatitude');
const inputLongitude = document.getElementById('inputLongitude');
const inputTemperature = document.getElementById('inputTemperature');
const inputHum = document.getElementById('inputHum');
const feedback = document.getElementById('feedback');
const liveupdate = document.getElementById('liveupdate');
const statusp = document.getElementById('statusp');
// ip for raspberry pi
const ip = "172.16.15.2"


// empty arrays for chart values
let xValues = [];
let yValues = [];

// declare chart
const TheChart = new Chart("myChart", {
  type: "line",
  data: {
    labels: xValues,
    datasets: [{
      backgroundColor:"rgba(0,0,255,1.0)",
      borderColor: "rgba(0,0,255,1.0)",
      label: "Temperature",
      data: yValues
    }]
  },
  options:{}
});
// helper update function for the chart, each time data is read(GET) it updates the chart with the new information
function updateChart(data) {
    xValues.length = 0;
    yValues.length = 0;

    data.forEach(element => {
        xValues.push(element.id);
        yValues.push(element.tmp);
    });

    TheChart.update();
}

// Function to clear the input fields with a button
function clearInputFields() {
    inputId.value = "";
    inputDate.value = "";
    inputTime.value = "";
    inputPlaceName.value = "";
    inputLatitude.value = "";
    inputLongitude.value = "";
    inputTemperature.value = "";
    inputHum.value = "";
    feedback.innerHTML = "";

}
// Put function to change data
function Put() {
    // check that all input fields are filled
    if (inputId.value == "" || inputDate.value == "" || inputTime.value == "" || inputPlaceName.value == "" || inputLatitude.value == "" || inputLongitude.value == "" || inputTemperature.value == "" || inputHum.value == "") {
        feedback.innerHTML = "Fill all input fields if you wanna change/add something!";
        return;
    }
    // put request with axios
    axios.put("http://"+ip+":8080/" + inputId.value, makeData()).then(response => {
        console.log("PUT OK", response.data);
        feedback.innerHTML = "Updated Successfully!";
    }).catch(error => { // error handling
        console.error("PUT failed: ", error);
        feedback.innerHTML = "Put error!";
    });
}
// Post function to send new data
function Post() {
    // check that all input fields are filled
    if (inputId.value == "" || inputDate.value == "" || inputTime.value == "" || inputPlaceName.value == "" || inputLatitude.value == "" || inputLongitude.value == "" || inputTemperature.value == "" || inputHum.value == "") {
        feedback.innerHTML = "Fill all input fields if you wanna add something!";
        return;
    }
    // post request with axios
    axios.post("http://"+ip+":8080/", makeData())
        .then(response => {
            console.log("POST OK", response.data);
            feedback.innerHTML = "Posted Successfully!";
        })
        .catch(error => { // error handling
            console.error("POST failed", error);
            feedback.innerHTML = "Post error!";
        });
}
// Delete function
function Delete() {
    axios.delete("http://"+ip + ":8080/" + inputId.value) // delete request with axios
        .then(response => {
            console.log("DELETE OK", response.data);
            feedback.innerHTML = "Deleted Successfully!";
        })
        .catch(error => { // error handling
            console.error("DELETE failed", error);
            feedback.innerHTML = "Delete error!";
        });
}
// Helper function to take input field values and put it into a json object
function makeData() {
    let data = {
        "id": parseInt(inputId.value),
        "date": inputDate.value,
        "time": inputTime.value,
        "Place": {
            "placename": inputPlaceName.value,
            "lat": parseFloat(inputLatitude.value),
            "lon": parseFloat(inputLongitude.value)
        },
        "tmp": parseFloat(inputTemperature.value),
        "hum": parseInt(inputHum.value)
    }
    console.log(data);
    return data;

}
// Get function for all
function GetAll() {
    axios.get("http://"+ip+":8080/").then(res => {
        console.log(res.data);

        // put data in table
        document.querySelector("tbody").innerHTML = ""; // clear table first
        // adding each entry into the table so we can view it
        res.data.forEach(element => {
            addRow(
                element.id,
                element.date,
                element.time,
                element.Place.placename,
                element.Place.lat,
                element.Place.lon,
                element.tmp,
                element.hum
            );
        });
        // update our chart with the new data
        updateChart(res.data);
    }).catch(error => { // error handling
        console.error("GET failed: ", error);
    });

}
// Get function by date
function GetByDate() {
    axios.get("http://"+ip+":8080/date/"+inputDate.value).then(res => {
        console.log(res.data);

        // put data in table
        document.querySelector("#outputTable tbody").innerHTML = "";
        // adding each entry into the table so we can view it
        res.data.forEach(element => {
            addRow(
                element.id,
                element.date,
                element.time,
                element.Place.placename,
                element.Place.lat,
                element.Place.lon,
                element.tmp,
                element.hum
            )
        })
        // update our chart with the new data
        updateChart(res.data);
    }).catch(error => {
        console.error("GET failed: ", error);
    });

}
// Get function by id
function GetByID() {
    axios.get("http://"+ip+":8080/"+inputId.value).then(res => {
        // put data in table
        document.querySelector("#outputTable tbody").innerHTML = "";
        // adding each entry into the table so we can view it
        res.data.forEach(element => {
            addRow(
                element.id,
                element.date,
                element.time,
                element.Place.placename,
                element.Place.lat,
                element.Place.lon,
                element.tmp,
                element.hum
            )
        })
        // update our chart with the new data
         updateChart(res.data);
    }).catch(error => { // error handling
        console.error("GET failed: ", error);
    });

}
// Function to get the latest 3 readings, returns the last 3 added to the vector in our main.cpp
function GetThree() {
    axios.get("http://"+ip+":8080/three").then(res => {
        // put data in table
        document.querySelector("#outputTable tbody").innerHTML = "";
        // adding each entry into the table so we can view it
        res.data.forEach(element => {
            addRow(
                element.id,
                element.date,
                element.time,
                element.Place.placename,
                element.Place.lat,
                element.Place.lon,
                element.tmp,
                element.hum
            )
        })
        // update our chart with the new data
         updateChart(res.data);
    }).catch(error => { // error handling
        console.error("GET failed: ", error);
    });


}
// Helper function to add a row with the readings
function addRow(id, date, time, placeName, latitude, longitude, temperature, humidity) {
    const tableBody = document.querySelector("#outputTable tbody"); // find our table
    const row = tableBody.insertRow(); // add a new empty row
    // insert the values into the correct cells
    row.insertCell(0).innerHTML = id;
    row.insertCell(1).innerHTML = date;
    row.insertCell(2).innerHTML = time;
    row.insertCell(3).innerHTML = placeName;
    row.insertCell(4).innerHTML = latitude.toFixed(2);
    row.insertCell(5).innerHTML = longitude.toFixed(2);
    row.insertCell(6).innerHTML = temperature.toFixed(2);
    row.insertCell(7).innerHTML = humidity.toFixed(2);
}
// websocket connection
function connectWebSocket() {
    // connect to right socket, here ws://172.16.15.2:8080/chat is our websocket to the pi
    const socket = new WebSocket("ws://"+ip+":8080/chat");
    // on open websoket
    socket.addEventListener("open", function(event) {   
        statusp.innerHTML = "WebSocket is connected";
    });
    // when we get a websocket message put it in the liveupdate
    socket.addEventListener("message", function(event) {
        console.log("WebSocket message received:", event.data);
        liveupdate.innerHTML = event.data;
        // get data via http when there is change
        GetAll();
    });
    // error handling
    socket.onerror = function(event) {
        console.error("WebSocket error: " + event);
        statusp.innerHTML = "WebSocket error: " + event;
    };
    // on close
    socket.onclose = function(event) {
        console.log("WebSocket is closed");
        statusp.innerHTML = "WebSocket is closed";
    };
}
