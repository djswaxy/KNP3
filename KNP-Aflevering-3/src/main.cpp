/*
 * KNP module 2 Sample starter code using Restinio library (HTTP with C++) for Client-Server
 * and you can also use this in your PRJ3 project
 * Underviser: "Jenny" Jung Min Kim
 *
 * Purpose:
 *   Minimal example showing how to use the Restinio library to handle HTTP protocol and
 *   HTTP-based Client–Server communication. 
 *   (You’ll learn HTTP and implementations in detail in November in the KNP course.)
 *
 * IMPORTANT — Adapt for your PRJ3 project:
 *   ( You will learn these steps in KNP module 2 gradually)
 *   1) Replace book_t/book_collection/book_collection_t/book_handler_t
 *      with your own data structure, collections, and handlers. 
 *   2) Update the initial values in main() to match your data and logic.
 *   3) Add the HTTP endpoints you need (GET/POST/PUT/DELETE, etc.).
 */

#include <iostream>
#include <restinio/all.hpp>
#include <json_dto/pub.hpp>
#include <restinio/websocket/websocket.hpp>

//=========================*/
// Example data structure
// TODO later: Replace 'book_t' with your own struct (e.g. something_t).
//=========================*/

struct Place_t {
	// name
	std::string m_placename;

	// latitude and longitude of the place
	float m_lat;
	float m_lon;

	Place_t() = default;
	Place_t(std::string placename, float lat, float lon) :
	m_placename(std::move(placename)),
	m_lat(std::move(lat)),
	m_lon(std::move(lon)) {}

	template<typename Json_Io>
	void json_io(Json_Io & io) {
		io & json_dto::mandatory("placename", m_placename) &
			json_dto::mandatory("lat", m_lat) &
			json_dto::mandatory("lon", m_lon);
	}

};
struct WeatherStation_t {
	int m_id; 
	std::string m_date;
	std::string m_time;
	Place_t m_Place;
	double m_tmp;
	int m_hum;

	WeatherStation_t() = default;
	WeatherStation_t(int id, std::string date, std::string time, Place_t Place, double tmp, int hum) :
	m_id{std::move(id)},
	m_date{std::move(date)},
	m_time{std::move(time)},
	m_Place{std::move(Place)},
	m_tmp{std::move(tmp)},
	m_hum{std::move(hum)}
	{}

	template<typename Json_Io>
	void json_io(Json_Io & io) {
		io & json_dto::mandatory("id", m_id) &
			json_dto::mandatory("date", m_date) &
				json_dto::mandatory("time", m_time) &
					json_dto::mandatory("Place", m_Place) &
					json_dto::mandatory("tmp", m_tmp) &
					json_dto::mandatory("hum", m_hum);

	}

};


using weather_collection_t = std::vector<WeatherStation_t>;

namespace rr = restinio::router;
using router_t = rr::express_router_t<>;


//websocket
namespace rws = restinio::websocket::basic;
using traits_t =
	restinio::traits_t<
		restinio::asio_timer_manager_t,
		restinio::single_threaded_ostream_logger_t,
		router_t>;
using ws_registry_t = std::map< std::uint64_t, rws::ws_handle_t >; // Alias for container with stored websocket handles.





//=========================*/
// HTTP handler class
// TODO later: Rename/modify methods for your data model
//=========================*/
class weather_handler_t
{
public:
	explicit weather_handler_t(weather_collection_t & weather_collection)
		: m_weather_collection(weather_collection) {}

	// OPTIONS for CORS
	auto options(restinio::request_handle_t req,
		restinio::router::route_params_t )
	{
		// let all methods be allowed for CORS preflight request
		const auto methods = "OPTIONS, GET, POST, PATCH, DELETE, PUT";
		auto resp = init_resp(req->create_response());
		resp.append_header(restinio::http_field::access_control_allow_methods, methods);
		resp.append_header(restinio::http_field::access_control_allow_headers, "content-type");
		// set max age for preflight
		resp.append_header(restinio::http_field::access_control_max_age, "86400");
		return resp.done();
	}

	// WEBSOCKET HANDLING CODE FROM SLIDES
	auto on_live_update(const restinio::request_handle_t& req,
					rr::route_params_t               params)
	{	// upgrade tcp to websocket
		if (restinio::http_connection_header_t::upgrade ==
			req->header().connection())
		{
			auto wsh = rws::upgrade<traits_t>(
				*req, rws::activation_t::immediate,
				[this](auto wsh, auto m)
				{
					if (rws::opcode_t::text_frame == m->opcode() ||
						rws::opcode_t::binary_frame == m->opcode() ||
						rws::opcode_t::continuation_frame == m->opcode())
					{
						wsh->send_message(*m);
					}
					else if (rws::opcode_t::ping_frame == m->opcode())
					{
						auto resp = *m;
						resp.set_opcode(rws::opcode_t::pong_frame);
						wsh->send_message(resp);
					}
					else if (rws::opcode_t::connection_close_frame == m->opcode())
					{
						m_registry.erase(wsh->connection_id());
					}
				});

			m_registry.emplace(wsh->connection_id(), wsh);

			return restinio::request_accepted();
		}
		// error handling
		return restinio::request_rejected();
	}


	// get list of all weathers (GET ALL)
	auto on_weather_list(const restinio::request_handle_t& req, rr::route_params_t) const
	{
		auto resp = init_resp(req->create_response());

		resp.set_body(json_dto::to_json(m_weather_collection));

		return resp.done();
	}
	// POST add new weather 
	auto on_new_weather(const restinio::request_handle_t& req, rr::route_params_t) const
	{
		auto resp = init_resp(req->create_response());
		try {
			auto parsed = json_dto::from_json<WeatherStation_t>(req->body());
			m_weather_collection.emplace_back(parsed);

			// websocket
			sendMessage("POST: " + std::to_string(parsed.m_id));

			resp.header().status_line(restinio::status_ok());

		}
		catch (const std::exception &) {
			mark_as_bad_request(resp);
		}
		return resp.done();
	}
	// GET by ID
	auto on_weather_get_id(const restinio::request_handle_t& req, rr::route_params_t params) const
	{
		auto resp = init_resp(req->create_response());
		std::vector<WeatherStation_t> weather_id;
		auto id = restinio::utils::unescape_percent_encoding(params["id"]);

		try {
			for (std::size_t i = 0; i < m_weather_collection.size(); i++) {
				const auto & b = m_weather_collection[i];
				if (b.m_id == std::stoi(id)) {
					weather_id.push_back(b);
				}
			}
			resp.set_body(json_dto::to_json(weather_id));
		}
		// error handling
		catch (const std::exception &) {
			mark_as_bad_request(resp);
		}
		return resp.done();
	}
	// GET by date
	auto on_get_date(const restinio::request_handle_t& req, rr::route_params_t params) const
	{
		auto resp = init_resp(req->create_response());
		std::vector<WeatherStation_t> weather_date;
		auto date = restinio::utils::unescape_percent_encoding(params["date"]);

		try {
			for (std::size_t i = 0; i < m_weather_collection.size(); i++) {
				const auto & b = m_weather_collection[i];
				if (b.m_date == date) {
					weather_date.push_back(b);
				}
			}
			resp.set_body(json_dto::to_json(weather_date));
		}
		// error handling
		catch (const std::exception &) {
			mark_as_bad_request(resp);
		}
		return resp.done();
	}
	// GET the latest 3 weathers
	auto on_get_three(const restinio::request_handle_t& req, rr::route_params_t params) const {
		auto resp = init_resp(req->create_response());

		try {
			// make vector
			std::vector<WeatherStation_t> weather_three(std::min<std::size_t>(3, m_weather_collection.size()));

			// sort from begin to end date and copy to weather_three
			std::partial_sort_copy(
				m_weather_collection.begin(),
				m_weather_collection.end(),
				weather_three.begin(),
				weather_three.end(),
				[&](const auto& a, const auto& b) {
					return (a.m_date) > (b.m_date);
				}
			);

			resp.set_body(json_dto::to_json(weather_three));
		}
		// error handling
		catch (const std::exception &) {
			mark_as_bad_request(resp);
		}
		return resp.done();
	}
	// put by id (edit)
	auto on_put_id(const restinio::request_handle_t& req, rr::route_params_t params) const {
		auto resp = init_resp(req->create_response());
		std::vector<WeatherStation_t> weather_id;
		auto id = restinio::utils::unescape_percent_encoding(params["id"]);

		try {
			for (std::size_t i = 0; i < m_weather_collection.size(); i++) {
				const auto & b = m_weather_collection[i];
				auto updated = json_dto::from_json<WeatherStation_t>(req->body());
				if (b.m_id == std::stoi(id)) {
					m_weather_collection[i] = updated;

					// websocket add here
					sendMessage("PUT: id = " + id);
				}
				else {
					weather_id.push_back(b);
				}
			}
			resp.set_body(json_dto::to_json(weather_id));
		}
		// error handling
		catch (const std::exception &) {
			mark_as_bad_request(resp);
		}
		return resp.done();
	}

	// DELETE by id
	auto on_delete_id(const restinio::request_handle_t& req, rr::route_params_t params) const {
		auto resp = init_resp(req->create_response());
		auto id = restinio::utils::unescape_percent_encoding(params["id"]);

		try {
			for (std::size_t i = 0; i < m_weather_collection.size(); i++) {
				const auto & b = m_weather_collection[i];
				if (b.m_id == std::stoi(id)) {
					// delete element
					m_weather_collection.erase(m_weather_collection.begin() + i);

					sendMessage("DELETE: id = " + id);
					resp.header().status_line(restinio::status_ok());
					resp.set_body(json_dto::to_json(m_weather_collection)); // return updated list
					break;
				}
				else {
					resp.header().status_line(restinio::status_not_found());
				}
			}
		}
		// error handling
		catch (const std::exception &) {
			mark_as_bad_request(resp);
		}
		return resp.done();
	}

private:
	weather_collection_t & m_weather_collection;  // TODO: Replace 'book_collection_t', m_books with your own ..
	ws_registry_t m_registry; // websocket registry
	template <typename RESP>
	static RESP init_resp(RESP resp) // you already have this function
	{
		resp.append_header("Server", "RESTinio sample server") // same as before
			.append_header_date_field()  // same as before
			.append_header("Content-Type", "application/json") //Todo: Change to "application/json"
			.append_header(restinio::http_field::access_control_allow_origin, "*");  //Todo: add this line to enable CORS - all origin allowed
		return resp;
	}

	static void mark_as_bad_request(auto & resp)  // (auto & resp) with C++20 , if C++17, it should be (RESP & resp)
	{
		resp.header().status_line(restinio::status_bad_request());
	}

	void sendMessage(std::string message) const
	{
		for (auto [k, v] : m_registry)
		{
			v->send_message(rws::final_frame, rws::opcode_t::text_frame, message);
		}
	}
};

//=========================*/
// Router setup
// TODO later: Add new endpoints for your project (HTTP POST, PUT, etc.) - we will learn gradually in lecture KNP module2
//=========================*/
auto server_handler(weather_collection_t & weather_collection) //replace book_ ..
{
	auto router = std::make_unique<router_t>();
	auto handler = std::make_shared<weather_handler_t>(std::ref(weather_collection));

	auto by = [&](auto method) {
		using namespace std::placeholders;
		return std::bind(method, handler, _1, _2);
	};

	// Example: GET /

	// all routing here
	router->http_get("/", by(&weather_handler_t::on_weather_list));
	router->http_post("/", by(&weather_handler_t::on_new_weather));
	router->add_handler(restinio::http_method_options(), "/", by(&weather_handler_t::options));
	router->http_get("/three", by(&weather_handler_t::on_get_three));
	router->http_get("/chat", by(&weather_handler_t::on_live_update));
	router->http_get("/date/:date", by(&weather_handler_t::on_get_date));
	router->http_get("/:id", by(&weather_handler_t::on_weather_get_id));
	router->http_put("/:id", by(&weather_handler_t::on_put_id));
	router->add_handler(restinio::http_method_options(), R"(/:id(\d+))", by(&weather_handler_t::options));
	router->add_handler(restinio::http_method_options(), "/", by(&weather_handler_t::options));
	router->http_delete("/:id", by(&weather_handler_t::on_delete_id));




	

	return router;
}

//=========================*/
// Main entry point
//=========================*/
int main()
{
	using namespace std::chrono;

	try
	{
		using traits_t = restinio::traits_t<
			restinio::asio_timer_manager_t,
			restinio::single_threaded_ostream_logger_t,
			router_t >;

		//=========================*/
		// TODO later: Replace this hardcoded collection with your own initial values
		//=========================*/


		// test code for weather station, initial values for the collection
		WeatherStation_t w1{1, "20251105", "12:53", Place_t{"Oslo", 13.75, 100.5}, 22, 50};
		WeatherStation_t w2{2, "20260423", "16:30", Place_t{"Berlin", 52.52, 13.40}, 20, 40};
		WeatherStation_t w3{3, "20260429", "17:20", Place_t{"Vinterbro", 11.32, 19.40}, 20, 11};

		weather_collection_t collection1{w1,w2,w3};

		//=========================*/
		// Run server
		// IMPORTANT:
		//   - "0.0.0.0" means server listens on ALL network interfaces.
		//   - Use Pi's IP + port 8080 to connect from another device.
		//=========================*/
		restinio::run(
			restinio::on_this_thread<traits_t>()
				.address("0.0.0.0")   // For Pi: allow access from outside
				.port(8080)           // Default port, change if needed
				.request_handler(server_handler(collection1))
				.read_next_http_message_timelimit(10s)
				.write_http_response_timelimit(1s)
				.handle_request_timeout(1s));
	}
	catch(const std::exception & ex)
	{
		std::cerr << "Error: " << ex.what() << std::endl;
		return 1;
	}

	return 0;
}
