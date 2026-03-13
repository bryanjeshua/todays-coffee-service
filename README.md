# Coffee Event System

This project demonstrates a simple event-driven microservices system using Node.js and Apache Kafka. A customer sends an order to the `Order Service`, Kafka delivers the event asynchronously, and two independent consumers react to the same event.

## Architecture

Flow:

`Customer -> Order Service (Producer) -> Kafka topic coffee_orders -> Notification Service + Inventory Service`

Services:

- `order-service`: receives HTTP orders and publishes Kafka events
- `notification-service`: consumes order events and prints a customer notification
- `inventory-service`: consumes order events and updates ingredient stock

## Why This Is Event-Driven

In an event-driven architecture, one service publishes an event when something happens, and other services react to that event independently.

In this system:

- The `Order Service` does not directly call the other services
- It only publishes an `order_created` event to Kafka
- Kafka acts as the message broker
- The consumers process the event asynchronously when they receive it

This is different from a request-response system, where one service waits for another service to respond immediately before continuing. Here, services are loosely coupled and can work independently.

## Kafka Concepts Used

### Producer

The producer is the `Order Service`. It sends messages to the Kafka topic:

- Topic: `coffee_orders`

### Consumers

Two consumers subscribe to the same topic:

- `notification-group`
- `inventory-group`

Because they are in different consumer groups, both services receive the same order event and process it separately.

### Asynchronous Communication

The HTTP request creates the order, but the follow-up actions happen asynchronously:

- Notification is printed by the `Notification Service`
- Inventory is reduced by the `Inventory Service`

The producer does not wait for these services to finish their work.

## Project Structure

```text
coffee-event-system/
|-- docker-compose.yml
|-- order-service/
|   |-- package.json
|   |-- public/
|   |   |-- app.js
|   |   |-- index.html
|   |   `-- styles.css
|   `-- server.js
|-- notification-service/
|   |-- package.json
|   |-- public/
|   |   |-- app.js
|   |   |-- index.html
|   |   `-- styles.css
|   `-- consumer.js
|-- inventory-service/
|   |-- package.json
|   |-- consumer.js
|   |-- public/
|   |   |-- app.js
|   |   |-- index.html
|   |   `-- styles.css
|   `-- inventory.js
`-- README.md
```

## Setup

Prerequisites:

- Node.js installed
- Docker Desktop installed

Install dependencies for each service:

```bash
cd order-service
npm install

cd ../notification-service
npm install

cd ../inventory-service
npm install
```

## Run The System

### Step 1: Start Kafka

From the project root:

```bash
docker compose up -d
```

Kafka will be available at:

- `localhost:9092`

### Step 2: Run Services

Open three terminals and run:

Terminal 1:

```bash
node order-service/server.js
```

Then open:

```text
http://localhost:3000
```

We can place orders from the frontend, and the `Order Service` will generate `order_id` values automatically such as `ORD-001`, `ORD-002`, and `ORD-003`.

Terminal 2:

```bash
node notification-service/consumer.js
```

Then open:

```text
http://localhost:3001
```

Terminal 3:

```bash
node inventory-service/consumer.js
```

Then open:

```text
http://localhost:3002
```

### Step 3: Send a Test Order

Use `curl`:

```bash
curl -X POST http://localhost:3000/orders \
-H "Content-Type: application/json" \
-d '{
  "customer_name":"Budi",
  "coffee_type":"Latte",
  "size":"Large"
}'
```

## Expected Output

Order Service:

```text
[Order Service] Order received from API
[Order Service -> Kafka] Published event: {
  event_type: 'order_created',
  order_id: 'ORD-001',
  customer_name: 'Budi',
  coffee_type: 'Latte',
  size: 'Large',
  timestamp: '2026-03-13T...'
}
```

Notification Service:

```text
[Kafka -> Notification Service] New coffee order received
Order ID: ORD-001
Coffee: Latte
Customer: Budi
```

Inventory Service:

```text
[Kafka -> Inventory Service] Processing order ORD-001
Inventory updated for order ORD-001
coffee_beans: 99
milk: 49
cups: 99
```

If the inventory runs out:

```text
Not enough inventory
```

Browser dashboards:

- `http://localhost:3000`: place new coffee orders
- `http://localhost:3001`: view consumed notification events
- `http://localhost:3002`: view live inventory levels and recent processing activity

## Event Payload

The producer sends this payload to Kafka:

```json
{
  "event_type": "order_created",
  "order_id": "ORD-001",
  "customer_name": "Budi",
  "coffee_type": "Latte",
  "size": "Large",
  "timestamp": "2026-03-13T12:00:00.000Z"
}
```

## Explanation

This assignment shows:

- One producer sending events to Kafka
- Multiple consumers handling the same event independently
- Loose coupling between services
- Asynchronous communication instead of direct request-response calls
- A simple browser frontend for creating coffee orders

### Demonstration
### Order Service publish Kafka Events and Inventory and Notification Service consume the Kafka Events
0. Initial State
![alt text](image-5.png)
![alt text](image-6.png)


1. Filling information order
![alt text](image.png)

2. Send order event
![alt text](image-12.png)
![alt text](image-13.png)

3. Inventory Service Consume
![alt text](image-10.png)
![alt text](image-11.png)

4. Notification Service Consume 
![alt text](image-8.png)
![alt text](image-9.png)
### Checking the topic of "coffee_orders" 
![alt text](image-14.png)


### Order Service could still working even though one of the service (either inventory or notification) is turned off
1. Notification turned off
![alt text](image-15.png)

2. Creating new order
![alt text](image-16.png)

3. Inventory still works
![alt text](image-17.png)
![alt text](image-18.png)

- Topic Shows
![alt text](image-19.png)

### Order Service could still working even though both of the other service is turned off
- Inventory Service turned off
![alt text](image-20.png)
- Notification Service turned off
![alt text](image-21.png)
- Order Still works
![alt text](image-22.png)
- Topic shown order still works
![alt text](image-23.png)
- After being turned on
![alt text](image-24.png)
![alt text](image-25.png)


### Sending Several Events. Explanation on how async works and the differentiation with ordinary req-response
Creating a lot of orders via postman
![alt text](image-26.png)
Can be seen on the topic via kafka
![alt text](image-27.png)
Result can be seen for both notification and inventory
![alt text](image-28.png)

### Answers
  Pengujian dilakukan dengan mengirim beberapa event order kopi melalui Order Service, baik dari frontend maupun endpoint POST /orders. Contoh pengujian  
  dilakukan dengan mengirim beberapa order secara berurutan, misalnya Latte, Cappuccino, dan Americano. Setiap order yang masuk akan diproses oleh Order  
  Service, lalu service tersebut membuat event order_created dan mengirimkannya ke topic Kafka coffee_orders. Setelah event masuk ke Kafka, Notification  
  Service dan Inventory Service akan mengonsumsi event yang sama secara terpisah sesuai consumer group masing-masing. Hasilnya, Notification Service      
  menampilkan detail order baru, sedangkan Inventory Service mengurangi stok bahan seperti coffee_beans, milk, dan cups.

  Mekanisme komunikasi asynchronous pada sistem ini bekerja dengan cara producer dan consumer tidak saling berhubungan secara langsung. Order Service     
  tidak perlu menunggu Notification Service atau Inventory Service selesai bekerja. Tugas Order Service hanya mengirim event ke Kafka. Setelah event      
  tersimpan di broker, Kafka akan meneruskan event tersebut ke service-service yang berlangganan topic tersebut. Dengan mekanisme ini, ketika beberapa    
  event dikirim sekaligus, Kafka dapat menampung event terlebih dahulu, lalu masing-masing consumer memprosesnya sesuai alurnya sendiri. Jika salah satu  
  consumer sedang mati atau terlambat aktif, event tetap tersimpan di Kafka dan bisa diproses saat consumer hidup kembali, selama offset consumer tersebut  belum melewati message yang ada.                                                                                                                        
                                                                                                                                                          
  Perbedaan utama dengan komunikasi request-response biasa adalah pada pola interaksi antar service. Pada request-response, sebuah service mengirim       
  request langsung ke service lain dan biasanya harus menunggu response sebelum proses dianggap selesai. Artinya, kedua service lebih saling bergantung   
  dan proses cenderung sinkron. Jika service tujuan lambat atau mati, maka service pengirim juga ikut terdampak. Sedangkan pada komunikasi asynchronous   
  berbasis event, producer cukup mengirim event ke broker tanpa harus mengetahui kapan atau bagaimana consumer memprosesnya. Hal ini membuat sistem       
  menjadi lebih longgar keterikatannya, lebih fleksibel, dan lebih tahan terhadap gangguan pada salah satu service.                                       
                                                                                                                                                          
  Kesimpulannya, dari hasil pengujian beberapa event dapat dilihat bahwa komunikasi asynchronous memungkinkan satu event diproses oleh banyak service     
  secara independen tanpa blocking. Pendekatan ini berbeda dari request-response biasa karena tidak mengharuskan producer menunggu balasan langsung dari  
  service lain, sehingga lebih cocok untuk sistem microservices yang membutuhkan skalabilitas dan loose coupling.  


### Disclaimer Penggunaan AI: 
Pengerajan dan penjelasan pada bagian ini disusun dengan bantuan AI yakni seperti chatgpt sebagai alat pendukung untuk merapikan uraian, menyusun kalimat akademik, dan mengklarifikasi konsep yang telah diimplementasikan pada proyek. Seluruh isi jawaban dan sistem tetap disusun dan diujikan sesuai pemahaman penulis terhadap sistem yang dibuat.       