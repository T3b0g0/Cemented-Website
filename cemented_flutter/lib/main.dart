import 'package:flutter/material.dart';
import 'pages/home.dart';

void main() {
  runApp(const CementedApp());
}

class CementedApp extends StatelessWidget {
  const CementedApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Cemented',
      theme: ThemeData(primarySwatch: Colors.blue),
      home: const HomePage(),
    );
  }
}
