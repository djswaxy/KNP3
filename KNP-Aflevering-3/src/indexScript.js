const inputId = document.getElementById('inputId');
const inputDate = document.getElementById('inputDate');
const inputTime = document.getElementById('inputTime');
const inputPlaceName = document.getElementById('inputPlaceName');
const inputLatitude = document.getElementById('inputLatitude');
const inputLongitude = document.getElementById('inputLongitude');
const inputTemperature = document.getElementById('inputTemperature');
const inputHum = document.getElementById('inputHum');
const ip = "http://172.16.15.2"
const feedback = document.getElementById('feedback');
const liveupdate = document.getElementById('liveupdate');
const statusp = document.getElementById('statusp');

let xValues = [];
let yValues = [];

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

function updateChart(data) {
    xValues.length = 0;
    yValues.length = 0;

    data.forEach(element => {
        xValues.push(element.id);
        yValues.push(element.tmp);
    });

    TheChart.update();
}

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
function Put() {
    if (inputId.value == "" || inputDate.value == "" || inputTime.value == "" || inputPlaceName.value == "" || inputLatitude.value == "" || inputLongitude.value == "" || inputTemperature.value == "" || inputHum.value == "") {
        feedback.innerHTML = "Fill all input fields if you wanna change/add something!";
        return;
    }
    axios.put(ip + ":8080/" + inputId.value, makeData()).then(response => {
        console.log("PUT OK", response.data);
        feedback.innerHTML = "Updated Successfully!";
    }).catch(error => {
        console.error("PUT failed: ", error);
    });
}
function Post() {
    if (inputId.value == "" || inputDate.value == "" || inputTime.value == "" || inputPlaceName.value == "" || inputLatitude.value == "" || inputLongitude.value == "" || inputTemperature.value == "" || inputHum.value == "") {
        feedback.innerHTML = "Fill all input fields if you wanna add something!";
        return;
    }
    axios.post(ip + ":8080/", makeData())
        .then(response => {
            console.log("POST OK", response.data);
        })
        .catch(error => {
            console.error("POST failed", error);
        });
}
function Delete() {
    axios.delete(ip + ":8080/" + inputId.value)
        .then(response => {
            console.log("DELETE OK", response.data);
            feedback.innerHTML = "Deleted Successfully!";
        })
        .catch(error => {
            console.error("DELETE failed", error);
        });
}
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
function GetAll() {
    axios.get(ip+":8080/").then(res => {
        console.log(res.data);

        // put data in table
        document.querySelector("tbody").innerHTML = "";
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
        updateChart(res.data);
    }).catch(error => {
        console.error("GET failed: ", error);
    });

}
function GetByDate() {
    axios.get(ip+":8080/date/"+inputDate.value).then(res => {
        console.log(res.data);

        // put data in table
        document.querySelector("#outputTable tbody").innerHTML = "";
        res.data.forEach(element => {

            // time
            // place {placename, lat, lon}
            // tmp
            // hum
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
        updateChart(res.data);
    }).catch(error => {
        console.error("GET failed: ", error);
    });

}
function GetByID() {
    axios.get(ip+":8080/"+inputId.value).then(res => {
        console.log(res.data);
        console.log(res.status);
        console.log(res.statusText);
        console.log(res.headers);
        console.log(res.config);
        // put data in table
        document.querySelector("#outputTable tbody").innerHTML = "";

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
         updateChart(res.data);
    }).catch(error => {
        console.error("GET failed: ", error);
    });

}
function GetThree() {
    axios.get(ip+":8080/three").then(res => {
        console.log(res.data);
        console.log(res.status);
        console.log(res.statusText);
        console.log(res.headers);
        console.log(res.config);
        // put data in table
        document.querySelector("#outputTable tbody").innerHTML = "";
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
         updateChart(res.data);
    }).catch(error => {
        console.error("GET failed: ", error);
    });


}

function addRow(id, date, time, placeName, latitude, longitude, temperature, humidity) {
    const tableBody = document.querySelector("#outputTable tbody");
    const row = tableBody.insertRow();
    row.insertCell(0).innerHTML = id;
    row.insertCell(1).innerHTML = date;
    row.insertCell(2).innerHTML = time;
    row.insertCell(3).innerHTML = placeName;
    row.insertCell(4).innerHTML = latitude.toFixed(2);
    row.insertCell(5).innerHTML = longitude.toFixed(2);
    row.insertCell(6).innerHTML = temperature.toFixed(2);
    row.insertCell(7).innerHTML = humidity.toFixed(2);
}

function connectWebSocket() {
    const socket = new WebSocket("ws://172.16.15.2:8080/chat");

    socket.addEventListener("open", function(event) {   
        statusp.innerHTML = "WebSocket is connected";
    });
    socket.addEventListener("message", function(event) {
        console.log("WebSocket message received:", event.data);
        liveupdate.innerHTML = event.data;
        // get data via http
        GetAll();
    });
    socket.onerror = function(event) {
        console.error("WebSocket error: " + event);
        statusp.innerHTML = "WebSocket error: " + event;
    };
    socket.onclose = function(event) {
        console.log("WebSocket is closed");
        statusp.innerHTML = "WebSocket is closed";
    };
}
