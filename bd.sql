CREATE DATABASE IF NOT EXISTS Abarrotec;
USE Abarrotec;

CREATE TABLE IF NOT EXISTS Usuario(
    idUsuario INT NOT NULL AUTO_INCREMENT,
    userName VARCHAR(15) NOT NULL,
    email VARCHAR(15) NOT NULL,
    password VARCHAR(15) NOT NULL,
    PRIMARY KEY(idUsuario)
);

CREATE TABLE IF NOT EXISTS Administrador(
    idAdmin INT NOT NULL AUTO_INCREMENT,
    PRIMARY KEY(idAdmin),
    FOREIGN KEY(idAdmin) REFERENCES Usuario(idUsuario)
);

CREATE TABLE IF NOT EXISTS Empleado(
    idEmpleado INT NOT NULL AUTO_INCREMENT,
    idAdmin INT NOT NULL,
    PRIMARY KEY(idEmpleado),
    FOREIGN KEY(idEmpleado) REFERENCES Usuario(idUsuario),
    FOREIGN KEY(idAdmin) REFERENCES Administrador(idAdmin)
);

CREATE TABLE IF NOT EXISTS Proveedor(
    idProveedor INT NOT NULL AUTO_INCREMENT,
    empresa VARCHAR(30) NOT NULL,
    telefono VARCHAR(10) NOT NULL,
    sede VARCHAR(20) NOT NULL,
    email VARCHAR(30) NOT NULL,
    idAdmin INT NOT NULL
    PRIMARY KEY(idProveedor),
    FOREIGN KEY(idAdmin) REFERENCES Administrador(idAdmin)
);

CREATE TABLE IF NOT EXISTS Venta(
    idVenta INT NOT NULL AUTO_INCREMENT,
    importe FLOAT NOT NULL,
    fecha DATE NOT NULL,
    direccion VARCHAR(15),
    fecha_entrega DATE,
    estado VARCHAR(9) NOT NULL,
    idUsuario INT NOT NULL,
    PRIMARY KEY(idVenta),
    FOREIGN KEY(idUsuario) REFERENCES Usuario(idUsuario)
);

CREATE TABLE IF NOT EXISTS Producto(
    idProducto INT NOT NULL AUTO_INCREMENT,
    productName VARCHAR(15) NOT NULL,
    price_provideer FLOAT NOT NULL,
    price_consumer FLOAT NOT NULL,
    existencias INT NOT NULL,
    minimo INT,
    imagen VARCHAR(255) NULL,
    idProveedor INT NOT NULL,
    PRIMARY KEY(idProducto),
    FOREIGN KEY(idProveedor) REFERENCES Proveedor(idProveedor)
);

CREATE TABLE IF NOT EXISTS VentaProducto(
    idProducto INT NOT NULL,
    idVenta INT NOT NULL,
    cantidad INT NOT NULL,
    FOREIGN KEY(idProducto) REFERENCES Producto(idProducto),
    FOREIGN KEY(idVenta) REFERENCES Venta(idVenta)
);

CREATE TABLE IF NOT EXISTS PagoVenta(
    idPagoVenta INT NOT NULL AUTO_INCREMENT,
    fecha DATE NOT NULL,
    idUsuario INT NOT NULL,
    idVenta INT NOT NULL,
    PRIMARY KEY(idPagoVenta),
    FOREIGN KEY(idUsuario) REFERENCES Usuario(idUsuario)
);

CREATE TABLE IF NOT EXISTS Compra(
    idCompra INT NOT NULL AUTO_INCREMENT,
    exporte FLOAT NOT NULL,
    fecha DATE NOT NULL,
    estado VARCHAR(9) NOT NULL,
    idAdmin INT NOT NULL,
    idProveedor INT NOT NULL,
    PRIMARY KEY(idCompra),
    FOREIGN KEY(idAdmin) REFERENCES Administrador(idAdmin),
    FOREIGN KEY(idProveedor) REFERENCES Proveedor(idProveedor)
);

CREATE TABLE IF NOT EXISTS CompraProducto(
    idCompra INT NOT NULL,
    idProducto INT NOT NULL,
    cantidad INT NOT NULL,
    FOREIGN KEY(idCompra) REFERENCES Compra(idCompra),
    FOREIGN KEY(idProducto) REFERENCES Producto(idProducto)
);

CREATE TABLE IF NOT EXISTS PagoCompra(
    idPagoCompra INT NOT NULL AUTO_INCREMENT,
    fecha DATE NOT NULL,
    idUsuario INT NOT NULL,
    idCompra INT NOT NULL,
    PRIMARY KEY(idPagoCompra),
    FOREIGN KEY(idUsuario) REFERENCES Usuario(idUsuario),
    FOREIGN KEY(idCompra) REFERENCES Compra(idCompra)
);
