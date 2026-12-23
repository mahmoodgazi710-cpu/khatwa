CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT, city TEXT, grade INTEGER);
INSERT INTO students VALUES (1,'Sara','Nablus',92),(2,'Omar','Ramallah',74),(3,'Lina','Nablus',81),(4,'Yousef','Hebron',66),(5,'Mona','Ramallah',88),(6,'Khaled','Nablus',59);
CREATE TABLE orders (id INTEGER PRIMARY KEY, student_id INTEGER REFERENCES students(id), item TEXT, price INTEGER);
INSERT INTO orders VALUES (1,1,'Book',18),(2,1,'Pen',4),(3,2,'Bag',35),(4,3,'Notebook',7),(5,5,'Book',18),(6,5,'Mouse',22);
