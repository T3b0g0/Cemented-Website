class Product {
  final int id;
  final String name;
  final String ref;
  final double price;
  final String type;
  final List<String> sizes;
  final String image;

  Product({required this.id, required this.name, required this.ref, required this.price, required this.type, required this.sizes, required this.image});

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: (json['id'] ?? 0) is int ? json['id'] : int.parse(json['id'].toString()),
      name: json['name'] ?? '',
      ref: json['ref'] ?? '',
      price: (json['price'] ?? 0).toDouble(),
      type: json['type'] ?? '',
      sizes: List<String>.from(json['sizes'] ?? []),
      image: json['image'] ?? '',
    );
  }
}
