import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show rootBundle;
import '../models/product.dart';
import '../widgets/product_card.dart';

class HomePage extends StatefulWidget {
  const HomePage({Key? key}) : super(key: key);

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  List<Product> products = [];
  bool loading = true;

  @override
  void initState() {
    super.initState();
    _loadProducts();
  }

  Future<void> _loadProducts() async {
    final jsonStr = await rootBundle.loadString('assets/products.json');
    final list = json.decode(jsonStr) as List<dynamic>;
    setState(() {
      products = list.map((e) => Product.fromJson(e)).toList();
      loading = false;
    });
  }

  void _showProduct(Product p) {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        title: Text(p.name),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SizedBox(height: 8),
            Text('Ref: ${p.ref}'),
            SizedBox(height: 8),
            Text('Price: \$${p.price.toStringAsFixed(2)}'),
            SizedBox(height: 8),
            Text('Sizes: ${p.sizes.join(', ')}'),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.of(context).pop(), child: Text('Close')),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (loading) return Center(child: CircularProgressIndicator());

    return Scaffold(
      appBar: AppBar(title: Text('Cemented')),
      drawer: Drawer(
        child: ListView(children: [DrawerHeader(child: Text('Menu')), ListTile(title: Text('Cart'))]),
      ),
      body: Padding(
        padding: const EdgeInsets.all(8.0),
        child: GridView.builder(
          gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, childAspectRatio: 0.72, crossAxisSpacing: 8, mainAxisSpacing: 8),
          itemCount: products.length,
          itemBuilder: (context, i) {
            final p = products[i];
            return ProductCard(product: p, onTap: () => _showProduct(p));
          },
        ),
      ),
    );
  }
}
