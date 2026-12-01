**GROUP 44 README**

Hello! 

To build our project please use the following commands when you are in the directory containing CMAKELists.txt and the /src/ and /external/ and so on folders:

```
cmake -S . -B build
cd build
make
```

Then you can start the server by typing:
```
./restinio_project
```

And it should output something like: 
```
[2026-12-01 16:01:01.180] TRACE: starting server on 0.0.0.0:8080
[2026-12-01 16:01:01.181]  INFO: init accept #0
[2026-12-01 16:01:01.181]  INFO: server started on 0.0.0.0:8080
```

Then you open (on your own machine, not the pi) the index.html inside the src directory.


*If you want to run it on the same machine, remember to change the "ip" variable to 0.0.0.0 instead of the raspberry pi's ip which is what it's currently set to.*
