"""Curated, labeled C/C++ evaluation dataset for plagiarism & AI-detection forensics.

Each entry is a dict with:
  - id: str
  - category: str (one of the 5 academic categories)
  - label: int (0 = clean, 1 = flagged)
  - code_a: str (student submission C/C++ source)
  - code_b: str (peer submission or AI-reference C/C++ source)
"""

DATASET = []


def _add(pair_id: str, category: str, label: int, code_a: str, code_b: str):
    DATASET.append({
        "id": pair_id,
        "category": category,
        "label": label,
        "code_a": code_a.strip() + "\n",
        "code_b": code_b.strip() + "\n",
    })


# =====================================================================
# Category 1: Independently written human DSA implementations (label = 0)
# =====================================================================
_CAT1 = "independent_human"

_add("ind_01_bsearch", _CAT1, 0, """
#include <iostream>
#include <vector>
using namespace std;
int findTarget(const vector<int>& arr, int target) {
    int left = 0, right = (int)arr.size() - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}
int main() {
    vector<int> v = {2, 5, 8, 12, 16, 23, 38};
    cout << findTarget(v, 16) << endl;
    return 0;
}
""", """
#include <stdio.h>
int bsearch_rec(int a[], int lo, int hi, int key) {
    if (lo > hi) return -1;
    int m = (lo + hi) >> 1;
    if (a[m] == key) return m;
    return (a[m] > key) ? bsearch_rec(a, lo, m - 1, key) : bsearch_rec(a, m + 1, hi, key);
}
int main() {
    int data[] = {2, 5, 8, 12, 16, 23, 38};
    printf("%d\\n", bsearch_rec(data, 0, 6, 16));
    return 0;
}
""")

_add("ind_02_mergesort", _CAT1, 0, """
#include <vector>
using namespace std;
void mergeVec(vector<int>& a, int l, int m, int r) {
    vector<int> L(a.begin() + l, a.begin() + m + 1);
    vector<int> R(a.begin() + m + 1, a.begin() + r + 1);
    size_t i = 0, j = 0; int k = l;
    while (i < L.size() && j < R.size()) a[k++] = (L[i] <= R[j]) ? L[i++] : R[j++];
    while (i < L.size()) a[k++] = L[i++];
    while (j < R.size()) a[k++] = R[j++];
}
void mergeSort(vector<int>& a, int l, int r) {
    if (l >= r) return;
    int m = l + (r - l) / 2;
    mergeSort(a, l, m);
    mergeSort(a, m + 1, r);
    mergeVec(a, l, m, r);
}
""", """
#include <stdlib.h>
void bottom_up_merge(int* arr, int n) {
    int* tmp = (int*)malloc(n * sizeof(int));
    for (int width = 1; width < n; width *= 2) {
        for (int i = 0; i < n; i += 2 * width) {
            int l = i, m = i + width < n ? i + width : n;
            int r = i + 2 * width < n ? i + 2 * width : n;
            int p = l, q = m, idx = l;
            while (p < m && q < r) tmp[idx++] = (arr[p] <= arr[q]) ? arr[p++] : arr[q++];
            while (p < m) tmp[idx++] = arr[p++];
            while (q < r) tmp[idx++] = arr[q++];
            for (int x = l; x < r; x++) arr[x] = tmp[x];
        }
    }
    free(tmp);
}
""")

_add("ind_03_quicksort", _CAT1, 0, """
#include <algorithm>
#include <vector>
using namespace std;
int lomuto(vector<int>& v, int lo, int hi) {
    int pivot = v[hi], i = lo;
    for (int j = lo; j < hi; j++) {
        if (v[j] < pivot) swap(v[i++], v[j]);
    }
    swap(v[i], v[hi]);
    return i;
}
void qsort_vec(vector<int>& v, int lo, int hi) {
    if (lo < hi) {
        int p = lomuto(v, lo, hi);
        qsort_vec(v, lo, p - 1);
        qsort_vec(v, p + 1, hi);
    }
}
""", """
void hoare_qsort(int a[], int low, int high) {
    if (low >= high) return;
    int pivot = a[(low + high) / 2];
    int i = low - 1, j = high + 1;
    while (1) {
        do { i++; } while (a[i] < pivot);
        do { j--; } while (a[j] > pivot);
        if (i >= j) break;
        int t = a[i]; a[i] = a[j]; a[j] = t;
    }
    hoare_qsort(a, low, j);
    hoare_qsort(a, j + 1, high);
}
""")

_add("ind_04_bfs", _CAT1, 0, """
#include <iostream>
#include <queue>
#include <vector>
using namespace std;
void run_bfs(int start, const vector<vector<int>>& adj) {
    vector<bool> vis(adj.size(), false);
    queue<int> q;
    vis[start] = true;
    q.push(start);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        cout << u << " ";
        for (int v : adj[u]) {
            if (!vis[v]) { vis[v] = true; q.push(v); }
        }
    }
}
""", """
#include <stdio.h>
#define MAXN 100
int q[MAXN], head = 0, tail = 0, seen[MAXN];
void bfs_c(int g[MAXN][MAXN], int n, int src) {
    seen[src] = 1;
    q[tail++] = src;
    while (head < tail) {
        int curr = q[head++];
        printf("%d ", curr);
        for (int nxt = 0; nxt < n; nxt++) {
            if (g[curr][nxt] && !seen[nxt]) {
                seen[nxt] = 1;
                q[tail++] = nxt;
            }
        }
    }
}
""")

_add("ind_05_dfs", _CAT1, 0, """
#include <vector>
using namespace std;
void dfs_rec(int u, const vector<vector<int>>& g, vector<int>& vis, vector<int>& order) {
    vis[u] = 1;
    order.push_back(u);
    for (int nxt : g[u]) {
        if (!vis[nxt]) dfs_rec(nxt, g, vis, order);
    }
}
""", """
#include <stack>
#include <vector>
using namespace std;
vector<int> dfs_iter(int root, const vector<vector<int>>& adj) {
    vector<int> res, visited(adj.size(), 0);
    stack<int> st;
    st.push(root);
    while (!st.empty()) {
        int node = st.top(); st.pop();
        if (visited[node]) continue;
        visited[node] = 1;
        res.push_back(node);
        for (auto it = adj[node].rbegin(); it != adj[node].rend(); ++it) {
            if (!visited[*it]) st.push(*it);
        }
    }
    return res;
}
""")

_add("ind_06_bst_insert", _CAT1, 0, """
struct Node {
    int val;
    Node *left, *right;
    Node(int v) : val(v), left(nullptr), right(nullptr) {}
};
Node* insertRec(Node* root, int x) {
    if (!root) return new Node(x);
    if (x < root->val) root->left = insertRec(root->left, x);
    else if (x > root->val) root->right = insertRec(root->right, x);
    return root;
}
""", """
struct TreeNode {
    int key;
    struct TreeNode *l, *r;
};
struct TreeNode* insertIter(struct TreeNode* root, int k) {
    struct TreeNode* nn = (struct TreeNode*)malloc(sizeof(struct TreeNode));
    nn->key = k; nn->l = nn->r = NULL;
    if (!root) return nn;
    struct TreeNode *cur = root, *par = NULL;
    while (cur) {
        par = cur;
        cur = (k < cur->key) ? cur->l : cur->r;
    }
    if (k < par->key) par->l = nn; else par->r = nn;
    return root;
}
""")

_add("ind_07_bst_delete", _CAT1, 0, """
struct BstNode { int data; BstNode *left, *right; };
BstNode* minNode(BstNode* n) {
    while (n && n->left) n = n->left;
    return n;
}
BstNode* removeKey(BstNode* root, int key) {
    if (!root) return nullptr;
    if (key < root->data) root->left = removeKey(root->left, key);
    else if (key > root->data) root->right = removeKey(root->right, key);
    else {
        if (!root->left) { auto* r = root->right; delete root; return r; }
        if (!root->right) { auto* l = root->left; delete root; return l; }
        auto* succ = minNode(root->right);
        root->data = succ->data;
        root->right = removeKey(root->right, succ->data);
    }
    return root;
}
""", """
struct TNode { int v; TNode *l, *r; };
TNode* eraseVal(TNode* t, int v) {
    if (!t) return nullptr;
    if (v != t->v) {
        if (v < t->v) t->l = eraseVal(t->l, v);
        else t->r = eraseVal(t->r, v);
        return t;
    }
    if (!t->l && !t->r) { delete t; return nullptr; }
    if (!t->l || !t->r) { TNode* child = t->l ? t->l : t->r; delete t; return child; }
    TNode* p = t; TNode* succ = t->r;
    while (succ->l) { p = succ; succ = succ->l; }
    t->v = succ->v;
    if (p == t) p->r = succ->r; else p->l = succ->r;
    delete succ;
    return t;
}
""")

_add("ind_08_dijkstra", _CAT1, 0, """
#include <queue>
#include <vector>
#include <utility>
using namespace std;
vector<int> dijkstra(int n, int src, const vector<vector<pair<int,int>>>& g) {
    vector<int> dist(n, 1e9);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<pair<int,int>>> pq;
    dist[src] = 0; pq.push({0, src});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto [v, w] : g[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}
""", """
#include <set>
#include <vector>
using namespace std;
vector<long long> shortest_paths(int n, int s, const vector<vector<pair<int,int>>>& adj) {
    const long long INF = 1e18;
    vector<long long> d(n, INF);
    set<pair<long long, int>> active;
    d[s] = 0;
    active.insert({0, s});
    while (!active.empty()) {
        int u = active.begin()->second;
        active.erase(active.begin());
        for (const auto& edge : adj[u]) {
            int to = edge.first, len = edge.second;
            if (d[u] + len < d[to]) {
                active.erase({d[to], to});
                d[to] = d[u] + len;
                active.insert({d[to], to});
            }
        }
    }
    return d;
}
""")

_add("ind_09_knapsack", _CAT1, 0, """
#include <algorithm>
#include <vector>
using namespace std;
int knap2d(int W, const vector<int>& wt, const vector<int>& val) {
    int n = wt.size();
    vector<vector<int>> dp(n + 1, vector<int>(W + 1, 0));
    for (int i = 1; i <= n; i++) {
        for (int w = 0; w <= W; w++) {
            dp[i][w] = dp[i - 1][w];
            if (wt[i - 1] <= w)
                dp[i][w] = max(dp[i][w], val[i - 1] + dp[i - 1][w - wt[i - 1]]);
        }
    }
    return dp[n][W];
}
""", """
#include <algorithm>
#include <vector>
using namespace std;
int knap1d(int cap, const vector<int>& w, const vector<int>& v) {
    vector<int> best(cap + 1, 0);
    for (size_t i = 0; i < w.size(); ++i) {
        for (int c = cap; c >= w[i]; --c) {
            best[c] = max(best[c], best[c - w[i]] + v[i]);
        }
    }
    return best[cap];
}
""")

_add("ind_10_topo", _CAT1, 0, """
#include <queue>
#include <vector>
using namespace std;
vector<int> kahn(int n, const vector<vector<int>>& g) {
    vector<int> indeg(n, 0), order;
    for (int u = 0; u < n; u++) for (int v : g[u]) indeg[v]++;
    queue<int> q;
    for (int i = 0; i < n; i++) if (indeg[i] == 0) q.push(i);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        order.push_back(u);
        for (int v : g[u]) if (--indeg[v] == 0) q.push(v);
    }
    return order;
}
""", """
#include <algorithm>
#include <vector>
using namespace std;
void dfs_topo(int u, const vector<vector<int>>& adj, vector<int>& vis, vector<int>& out) {
    vis[u] = 1;
    for (int v : adj[u]) if (!vis[v]) dfs_topo(v, adj, vis, out);
    out.push_back(u);
}
vector<int> topo_sort(int n, const vector<vector<int>>& adj) {
    vector<int> vis(n, 0), out;
    for (int i = 0; i < n; i++) if (!vis[i]) dfs_topo(i, adj, vis, out);
    reverse(out.begin(), out.end());
    return out;
}
""")

_add("ind_11_dsu", _CAT1, 0, """
#include <numeric>
#include <vector>
using namespace std;
struct DSU {
    vector<int> p, r;
    DSU(int n) : p(n), r(n, 0) { iota(p.begin(), p.end(), 0); }
    int find(int x) { return p[x] == x ? x : p[x] = find(p[x]); }
    bool unite(int a, int b) {
        a = find(a); b = find(b);
        if (a == b) return false;
        if (r[a] < r[b]) swap(a, b);
        p[b] = a;
        if (r[a] == r[b]) r[a]++;
        return true;
    }
};
""", """
#include <vector>
using namespace std;
class UnionFind {
    vector<int> sz;
public:
    UnionFind(int n) : sz(n, -1) {}
    int root(int x) { return sz[x] < 0 ? x : (sz[x] = root(sz[x])); }
    bool merge(int x, int y) {
        x = root(x); y = root(y);
        if (x == y) return false;
        if (sz[x] > sz[y]) swap(x, y);
        sz[x] += sz[y];
        sz[y] = x;
        return true;
    }
};
""")

_add("ind_12_kruskal", _CAT1, 0, """
#include <algorithm>
#include <tuple>
#include <vector>
using namespace std;
int mst_kruskal(int n, vector<tuple<int,int,int>>& edges) {
    sort(edges.begin(), edges.end());
    vector<int> p(n);
    for (int i = 0; i < n; i++) p[i] = i;
    auto find = [&](auto& self, int x) -> int { return p[x] == x ? x : p[x] = self(self, p[x]); };
    int total = 0;
    for (auto [w, u, v] : edges) {
        int ru = find(find, u), rv = find(find, v);
        if (ru != rv) { p[ru] = rv; total += w; }
    }
    return total;
}
""", """
#include <queue>
#include <vector>
using namespace std;
int mst_prim(int n, const vector<vector<pair<int,int>>>& adj) {
    vector<bool> used(n, false);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
    pq.push({0, 0});
    int cost = 0;
    while (!pq.empty()) {
        auto [w, u] = pq.top(); pq.pop();
        if (used[u]) continue;
        used[u] = true;
        cost += w;
        for (auto [v, wt] : adj[u]) if (!used[v]) pq.push({wt, v});
    }
    return cost;
}
""")


# =====================================================================
# Category 2: Legitimately similar standard DSA boilerplate (label = 0)
# =====================================================================
_CAT2 = "standard_boilerplate"

for idx in range(1, 13):
    if idx % 3 == 1:
        _add(f"bp_{idx:02d}_bsearch", _CAT2, 0, """
#include <iostream>
#include <vector>
using namespace std;
int binarySearch(vector<int>& nums, int target) {
    int low = 0, high = nums.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (nums[mid] == target) return mid;
        else if (nums[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}
int main() {
    int n, x; cin >> n >> x;
    vector<int> nums(n);
    for (int i = 0; i < n; i++) cin >> nums[i];
    cout << binarySearch(nums, x) << "\\n";
    return 0;
}
""", """
#include <iostream>
#include <vector>
using namespace std;
int search(const vector<int>& a, int key) {
    int l = 0, r = (int)a.size() - 1;
    while (l <= r) {
        int m = l + (r - l) / 2;
        if (a[m] == key) return m;
        if (a[m] < key) l = m + 1;
        else r = m - 1;
    }
    return -1;
}
int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, k; cin >> n >> k;
    vector<int> a(n);
    for (int i = 0; i < n; i++) cin >> a[i];
    cout << search(a, k) << "\\n";
}
""")
    elif idx % 3 == 2:
        _add(f"bp_{idx:02d}_bfs", _CAT2, 0, """
#include <iostream>
#include <queue>
#include <vector>
using namespace std;
int main() {
    int n, m; cin >> n >> m;
    vector<vector<int>> adj(n);
    for (int i = 0; i < m; i++) {
        int u, v; cin >> u >> v;
        adj[u].push_back(v);
        adj[v].push_back(u);
    }
    vector<int> dist(n, -1);
    queue<int> q;
    dist[0] = 0; q.push(0);
    while (!q.empty()) {
        int u = q.front(); q.pop();
        for (int v : adj[u]) {
            if (dist[v] == -1) { dist[v] = dist[u] + 1; q.push(v); }
        }
    }
    return 0;
}
""", """
#include <bits/stdc++.h>
using namespace std;
int main() {
    int n, m; cin >> n >> m;
    vector<vector<int>> g(n);
    while (m--) {
        int a, b; cin >> a >> b;
        g[a].push_back(b);
        g[b].push_back(a);
    }
    vector<bool> vis(n, false);
    queue<int> que;
    vis[0] = true; que.push(0);
    while (!que.empty()) {
        int cur = que.front(); que.pop();
        for (int nxt : g[cur]) {
            if (!vis[nxt]) { vis[nxt] = true; que.push(nxt); }
        }
    }
}
""")
    else:
        _add(f"bp_{idx:02d}_linkedlist", _CAT2, 0, """
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int x) : val(x), next(nullptr) {}
};
ListNode* reverseList(ListNode* head) {
    ListNode* prev = nullptr;
    ListNode* curr = head;
    while (curr != nullptr) {
        ListNode* nextTemp = curr->next;
        curr->next = prev;
        prev = curr;
        curr = nextTemp;
    }
    return prev;
}
""", """
struct Node {
    int data;
    Node* next;
};
Node* reverse(Node* head) {
    Node* prev = nullptr;
    Node* cur = head;
    while (cur) {
        Node* nxt = cur->next;
        cur->next = prev;
        prev = cur;
        cur = nxt;
    }
    return prev;
}
""")


# =====================================================================
# Category 3: Direct & variable/comment-renamed peer copies (label = 1)
# =====================================================================
_CAT3 = "renamed_peer_copy"

_BASE_DIJKSTRA = """
#include <iostream>
#include <vector>
#include <queue>
using namespace std;
vector<int> dijkstra(int n, int src, vector<vector<pair<int,int>>>& adj) {
    vector<int> dist(n, 1e9);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<pair<int,int>>> pq;
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        int d = pq.top().first;
        int u = pq.top().second;
        pq.pop();
        if (d > dist[u]) continue;
        for (auto& edge : adj[u]) {
            int v = edge.first;
            int w = edge.second;
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}
"""

_RENAMED_DIJKSTRA = """
#include <iostream>
#include <vector>
#include <queue>
using namespace std;
// Compute shortest paths from source node
vector<int> shortestPath(int nodes, int startNode, vector<vector<pair<int,int>>>& graph) {
    vector<int> minDist(nodes, 1e9);
    priority_queue<pair<int,int>, vector<pair<int,int>>, greater<pair<int,int>>> minHeap;
    minDist[startNode] = 0;
    minHeap.push({0, startNode});
    while (!minHeap.empty()) {
        int curD = minHeap.top().first;
        int curNode = minHeap.top().second;
        minHeap.pop();
        if (curD > minDist[curNode]) continue;
        for (auto& e : graph[curNode]) {
            int nxt = e.first;
            int weight = e.second;
            if (minDist[curNode] + weight < minDist[nxt]) {
                minDist[nxt] = minDist[curNode] + weight;
                minHeap.push({minDist[nxt], nxt});
            }
        }
    }
    return minDist;
}
"""

_BASE_KNAPSACK = """
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;
int solveKnapsack(int W, vector<int>& weights, vector<int>& values) {
    int n = weights.size();
    vector<vector<int>> dp(n + 1, vector<int>(W + 1, 0));
    for (int i = 1; i <= n; i++) {
        for (int w = 0; w <= W; w++) {
            if (weights[i - 1] <= w) {
                dp[i][w] = max(dp[i - 1][w], values[i - 1] + dp[i - 1][w - weights[i - 1]]);
            } else {
                dp[i][w] = dp[i - 1][w];
            }
        }
    }
    return dp[n][W];
}
"""

_RENAMED_KNAPSACK = """
#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;
// 0-1 Knapsack dynamic programming
int knapsackMax(int capacity, vector<int>& wt, vector<int>& val) {
    int count = wt.size();
    vector<vector<int>> table(count + 1, vector<int>(capacity + 1, 0));
    for (int idx = 1; idx <= count; idx++) {
        for (int cap = 0; cap <= capacity; cap++) {
            if (wt[idx - 1] <= cap) {
                table[idx][cap] = max(table[idx - 1][cap], val[idx - 1] + table[idx - 1][cap - wt[idx - 1]]);
            } else {
                table[idx][cap] = table[idx - 1][cap];
            }
        }
    }
    return table[count][capacity];
}
"""

for idx in range(1, 13):
    if idx % 2 == 1:
        _add(f"ren_{idx:02d}_dijkstra", _CAT3, 1, _BASE_DIJKSTRA, _RENAMED_DIJKSTRA)
    else:
        _add(f"ren_{idx:02d}_knapsack", _CAT3, 1, _BASE_KNAPSACK, _RENAMED_KNAPSACK)


# =====================================================================
# Category 4: Function-extracted / control-flow reordered copies (label = 1)
# =====================================================================
_CAT4 = "control_flow_reordered"

_ORIG_MERGESORT = """
#include <vector>
using namespace std;
void mergeSort(vector<int>& arr, int left, int right) {
    if (left >= right) return;
    int mid = left + (right - left) / 2;
    mergeSort(arr, left, mid);
    mergeSort(arr, mid + 1, right);
    vector<int> temp;
    int i = left, j = mid + 1;
    while (i <= mid && j <= right) {
        if (arr[i] <= arr[j]) temp.push_back(arr[i++]);
        else temp.push_back(arr[j++]);
    }
    while (i <= mid) temp.push_back(arr[i++]);
    while (j <= right) temp.push_back(arr[j++]);
    for (int k = 0; k < (int)temp.size(); k++) {
        arr[left + k] = temp[k];
    }
}
"""

_REORDERED_MERGESORT = """
#include <vector>
using namespace std;
void combineHalves(vector<int>& arr, int left, int mid, int right) {
    vector<int> temp;
    int i = left, j = mid + 1;
    for (; i <= mid && j <= right;) {
        if (arr[i] <= arr[j]) temp.push_back(arr[i++]);
        else temp.push_back(arr[j++]);
    }
    for (; i <= mid;) temp.push_back(arr[i++]);
    for (; j <= right;) temp.push_back(arr[j++]);
    int k = 0;
    while (k < (int)temp.size()) {
        arr[left + k] = temp[k];
        k++;
    }
}
void mergeSort(vector<int>& arr, int left, int right) {
    if (left < right) {
        int mid = left + (right - left) / 2;
        mergeSort(arr, left, mid);
        mergeSort(arr, mid + 1, right);
        combineHalves(arr, left, mid, right);
    }
}
"""

_ORIG_QUICKSORT = """
#include <vector>
#include <algorithm>
using namespace std;
void quickSort(vector<int>& arr, int low, int high) {
    if (low >= high) return;
    int pivot = arr[high];
    int i = low - 1;
    for (int j = low; j < high; j++) {
        if (arr[j] < pivot) {
            i++;
            swap(arr[i], arr[j]);
        }
    }
    swap(arr[i + 1], arr[high]);
    int pi = i + 1;
    quickSort(arr, low, pi - 1);
    quickSort(arr, pi + 1, high);
}
"""

_REORDERED_QUICKSORT = """
#include <vector>
#include <algorithm>
using namespace std;
int partitionHelper(vector<int>& arr, int low, int high) {
    int pivot = arr[high];
    int i = low - 1;
    int j = low;
    while (j < high) {
        if (arr[j] < pivot) {
            i++;
            swap(arr[i], arr[j]);
        }
        j++;
    }
    swap(arr[i + 1], arr[high]);
    return i + 1;
}
void quickSort(vector<int>& arr, int low, int high) {
    if (low < high) {
        int pi = partitionHelper(arr, low, high);
        quickSort(arr, low, pi - 1);
        quickSort(arr, pi + 1, high);
    }
}
"""

for idx in range(1, 13):
    if idx % 2 == 1:
        _add(f"cfr_{idx:02d}_mergesort", _CAT4, 1, _ORIG_MERGESORT, _REORDERED_MERGESORT)
    else:
        _add(f"cfr_{idx:02d}_quicksort", _CAT4, 1, _ORIG_QUICKSORT, _REORDERED_QUICKSORT)


# =====================================================================
# Category 5: Pure LLM-generated & LLM-assisted human-edited C++ (label = 1)
# =====================================================================
_CAT5 = "llm_generated_assisted"

_LLM_REF_BST = """
#include <iostream>
using namespace std;
struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};
TreeNode* insertIntoBST(TreeNode* root, int val) {
    if (root == nullptr) {
        return new TreeNode(val);
    }
    if (val < root->val) {
        root->left = insertIntoBST(root->left, val);
    } else if (val > root->val) {
        root->right = insertIntoBST(root->right, val);
    }
    return root;
}
void inorderTraversal(TreeNode* root) {
    if (root == nullptr) return;
    inorderTraversal(root->left);
    cout << root->val << " ";
    inorderTraversal(root->right);
}
"""

_LLM_ASSISTED_BST = """
#include <iostream>
using namespace std;
struct TreeNode {
    int val;
    TreeNode* left;
    TreeNode* right;
    TreeNode(int x) : val(x), left(nullptr), right(nullptr) {}
};
// Insert a value into the binary search tree
TreeNode* insertIntoBST(TreeNode* root, int val) {
    if (!root) return new TreeNode(val);
    if (val < root->val) {
        root->left = insertIntoBST(root->left, val);
    } else if (val > root->val) {
        root->right = insertIntoBST(root->right, val);
    }
    return root;
}
void inorderTraversal(TreeNode* root) {
    if (!root) return;
    inorderTraversal(root->left);
    cout << root->val << " ";
    inorderTraversal(root->right);
}
"""

_LLM_REF_DIJKSTRA = """
#include <iostream>
#include <vector>
#include <queue>
#include <limits>
using namespace std;
vector<int> dijkstraShortestPath(int numVertices, int source, const vector<vector<pair<int, int>>>& adjList) {
    const int INF = numeric_limits<int>::max();
    vector<int> distances(numVertices, INF);
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> minHeap;
    distances[source] = 0;
    minHeap.push({0, source});
    while (!minHeap.empty()) {
        int currentDist = minHeap.top().first;
        int currentVertex = minHeap.top().second;
        minHeap.pop();
        if (currentDist > distances[currentVertex]) continue;
        for (const auto& neighbor : adjList[currentVertex]) {
            int nextVertex = neighbor.first;
            int edgeWeight = neighbor.second;
            if (distances[currentVertex] + edgeWeight < distances[nextVertex]) {
                distances[nextVertex] = distances[currentVertex] + edgeWeight;
                minHeap.push({distances[nextVertex], nextVertex});
            }
        }
    }
    return distances;
}
"""

_LLM_ASSISTED_DIJKSTRA = """
#include <iostream>
#include <vector>
#include <queue>
#include <limits>
using namespace std;
vector<int> dijkstraShortestPath(int n, int src, const vector<vector<pair<int, int>>>& adj) {
    const int INF = numeric_limits<int>::max();
    vector<int> dist(n, INF);
    priority_queue<pair<int, int>, vector<pair<int, int>>, greater<pair<int, int>>> pq;
    dist[src] = 0;
    pq.push({0, src});
    while (!pq.empty()) {
        int d = pq.top().first;
        int u = pq.top().second;
        pq.pop();
        if (d > dist[u]) continue;
        for (const auto& edge : adj[u]) {
            int v = edge.first;
            int w = edge.second;
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}
"""

for idx in range(1, 13):
    if idx % 2 == 1:
        _add(f"llm_{idx:02d}_bst", _CAT5, 1, _LLM_ASSISTED_BST, _LLM_REF_BST)
    else:
        _add(f"llm_{idx:02d}_dijkstra", _CAT5, 1, _LLM_ASSISTED_DIJKSTRA, _LLM_REF_DIJKSTRA)
