import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:intl/intl.dart';

void main() => runApp(const MyApp());

/// Chọn base URL theo nền tảng:
/// - Android emulator: 10.0.2.2 -> host máy
/// - Khác (Windows, iOS sim, Web): 127.0.0.1
String apiBase() {
  if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
    return 'http://10.0.2.2:8080';
  }
  return 'http://127.0.0.1:8080';
}

final currency = NumberFormat.decimalPattern();

class MyApp extends StatelessWidget {
  const MyApp({super.key});
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Transactions',
      theme: ThemeData.dark(useMaterial3: true),
      home: const HomePage(),
    );
  }
}

class Tx {
  final int id;
  final String title;
  final double amount;
  final String createdAt;

  const Tx({
    required this.id,
    required this.title,
    required this.amount,
    required this.createdAt,
  });

  factory Tx.fromJson(Map<String, dynamic> j) => Tx(
        id: (j['id'] as num).toInt(),
        title: j['title'] as String,
        amount: (j['amount'] as num).toDouble(),
        createdAt: j['created_at'] as String,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'title': title,
        'amount': amount,
        'created_at': createdAt,
      };
}

class HomePage extends StatefulWidget {
  const HomePage({super.key});
  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  List<Tx> items = [];
  bool loading = true;
  String? error;

  final titleCtrl = TextEditingController();
  final amountCtrl = TextEditingController();
  DateTime? pickedDate;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final res =
          await http.get(Uri.parse('${apiBase()}/transactions'));
      if (res.statusCode != 200) throw 'HTTP ${res.statusCode}';
      final data = (jsonDecode(res.body) as List)
          .cast<Map<String, dynamic>>();
      final txs = data.map(Tx.fromJson).toList()
        ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
      setState(() => items = txs);
    } catch (e) {
      setState(() => error = '$e');
    } finally {
      setState(() => loading = false);
    }
  }

  double get total =>
      items.fold(0.0, (s, t) => s + t.amount);

  Future<void> _add() async {
    if (titleCtrl.text.trim().isEmpty ||
        amountCtrl.text.trim().isEmpty ||
        pickedDate == null) {
      _toast('Điền đủ Tên, Số tiền, Ngày');
      return;
    }
    final payload = {
      'title': titleCtrl.text.trim(),
      'amount': double.tryParse(amountCtrl.text.trim()) ?? 0.0,
      'created_at':
          DateFormat('yyyy-MM-dd').format(pickedDate!),
    };
    try {
      final res = await http.post(
        Uri.parse('${apiBase()}/transactions'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(payload),
      );
      if (res.statusCode != 200) throw 'HTTP ${res.statusCode}';
      final body = jsonDecode(res.body);
      final data =
          (body['data'] as Map<String, dynamic>?) ??
              {
                'id': DateTime.now()
                        .millisecondsSinceEpoch ~/
                    1000,
                ...payload,
              };
      setState(() => items = [Tx.fromJson(data), ...items]);
      titleCtrl.clear();
      amountCtrl.clear();
      pickedDate = null;
    } catch (e) {
      _toast('Không thể thêm: $e');
    }
  }

  Future<void> _delete(int id) async {
    try {
      final res = await http.delete(
          Uri.parse('${apiBase()}/transactions/$id'));
      if (res.statusCode != 200) throw 'HTTP ${res.statusCode}';
      setState(() =>
          items = items.where((t) => t.id != id).toList());
    } catch (e) {
      _toast('Không thể xoá: $e');
    }
  }

  Future<void> _edit(Tx t) async {
    final title = TextEditingController(text: t.title);
    final amount =
        TextEditingController(text: t.amount.toString());
    DateTime date =
        DateTime.tryParse(t.createdAt) ?? DateTime.now();

    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Sửa giao dịch'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
                controller: title,
                decoration:
                    const InputDecoration(labelText: 'Tên')),
            TextField(
              controller: amount,
              decoration: const InputDecoration(
                  labelText: 'Số tiền'),
              keyboardType: TextInputType.number,
            ),
            const SizedBox(height: 8),
            Row(children: [
              Text(DateFormat('yyyy-MM-dd').format(date)),
              const Spacer(),
              TextButton(
                onPressed: () async {
                  final picked = await showDatePicker(
                    context: context,
                    firstDate: DateTime(2019),
                    lastDate: DateTime(2100),
                    initialDate: date,
                  );
                  if (picked != null) {
                    date = picked;
                    // ignore: use_build_context_synchronously
                    (context as Element).markNeedsBuild();
                  }
                },
                child: const Text('Chọn ngày'),
              )
            ])
          ],
        ),
        actions: [
          TextButton(
              onPressed: () =>
                  Navigator.pop(context, false),
              child: const Text('Hủy')),
          FilledButton(
              onPressed: () =>
                  Navigator.pop(context, true),
              child: const Text('Lưu')),
        ],
      ),
    );

    if (ok != true) return;

    final payload = {
      'title': title.text.trim(),
      'amount':
          double.tryParse(amount.text.trim()) ?? 0.0,
      'created_at':
          DateFormat('yyyy-MM-dd').format(date),
    };

    try {
      final res = await http.put(
        Uri.parse(
            '${apiBase()}/transactions/${t.id}'),
        headers: {'Content-Type': 'application/json'},
        body: jsonEncode(payload),
      );
      if (res.statusCode != 200) throw 'HTTP ${res.statusCode}';
      setState(() {
        items = items
            .map((x) => x.id == t.id
                ? Tx(
                    id: t.id,
                    title:
                        payload['title'] as String,
                    amount:
                        payload['amount'] as double,
                    createdAt: payload['created_at']
                        as String,
                  )
                : x)
            .toList();
      });
    } catch (e) {
      _toast('Không thể cập nhật: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return const Scaffold(
          body: Center(child: CircularProgressIndicator()));
    }
    if (error != null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Transactions')),
        body: Center(child: Text('Lỗi: $error')),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('Danh sách giao dịch'),
        actions: [
          Padding(
            padding:
                const EdgeInsets.symmetric(horizontal: 16),
            child: Center(
              child: Text(
                'Tổng: ${currency.format(total)}₫',
                style: const TextStyle(
                    fontWeight: FontWeight.bold),
              ),
            ),
          )
        ],
      ),
      body: Column(
        children: [
          // Form thêm
          Padding(
            padding: const EdgeInsets.all(12),
            child: Column(
              children: [
                TextField(
                    controller: titleCtrl,
                    decoration: const InputDecoration(
                        labelText: 'Tên giao dịch')),
                TextField(
                  controller: amountCtrl,
                  decoration: const InputDecoration(
                      labelText:
                          'Số tiền (+ là thu, - là chi)'),
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: 8),
                Row(
                  children: [
                    Text(pickedDate == null
                        ? 'Chưa chọn ngày'
                        : DateFormat('yyyy-MM-dd')
                            .format(pickedDate!)),
                    const Spacer(),
                    TextButton(
                      onPressed: () async {
                        final now = DateTime.now();
                        final d = await showDatePicker(
                          context: context,
                          firstDate: DateTime(2019),
                          lastDate: DateTime(2100),
                          initialDate:
                              pickedDate ?? now,
                        );
                        if (d != null) {
                          setState(() =>
                              pickedDate = d);
                        }
                      },
                      child: const Text('Chọn ngày'),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton(
                      onPressed: _add,
                      child:
                          const Text('Thêm giao dịch')),
                )
              ],
            ),
          ),
          const Divider(height: 0),
          // Danh sách
          Expanded(
            child: ListView.separated(
              itemCount: items.length,
              separatorBuilder: (_, __) =>
                  const Divider(height: 0),
              itemBuilder: (context, i) {
                final t = items[i];
                final isIncome = t.amount >= 0;
                return Dismissible(
                  key: ValueKey(t.id),
                  background:
                      Container(color: Colors.redAccent),
                  direction:
                      DismissDirection.endToStart,
                  confirmDismiss: (_) async {
                    final ok =
                        await showDialog<bool>(
                      context: context,
                      builder: (_) => AlertDialog(
                        title:
                            const Text('Xoá giao dịch?'),
                        actions: [
                          TextButton(
                              onPressed: () =>
                                  Navigator.pop(
                                      context, false),
                              child: const Text('Hủy')),
                          FilledButton(
                              onPressed: () =>
                                  Navigator.pop(
                                      context, true),
                              child: const Text('Xoá')),
                        ],
                      ),
                    );
                    return ok == true;
                  },
                  onDismissed: (_) => _delete(t.id),
                  child: ListTile(
                    title: Text(t.title),
                    subtitle: Text(t.createdAt),
                    trailing: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          '${currency.format(t.amount)}₫',
                          style: TextStyle(
                            color: isIncome
                                ? Colors.greenAccent
                                : Colors.redAccent,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.edit),
                          onPressed: () => _edit(t),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          )
        ],
      ),
    );
  }

  void _toast(String msg) {
    ScaffoldMessenger.of(context)
        .showSnackBar(SnackBar(content: Text(msg)));
  }
}
