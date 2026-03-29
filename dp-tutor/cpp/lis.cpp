// ═══════════════════════════════════════════════════════
//  LIS — Longest Increasing Subsequence  (O(n²) DP)
//  Input  (stdin): n  a1 a2 ... an
//  Output (stdout): JSON with full DP step trace
// ═══════════════════════════════════════════════════════
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

string jesc(const string& s){
    string r;
    for(unsigned char c:s){
        if(c=='"')  r+="\\\"";
        else if(c=='\\') r+="\\\\";
        else if(c=='\n') r+="\\n";
        else if(c=='\r') r+="\\r";
        else r+=c;
    }
    return r;
}

string dp1d_int(const vector<int>& dp){
    string r="[";
    for(int i=0;i<(int)dp.size();i++){
        if(i) r+=",";
        r+=to_string(dp[i]);
    }
    return r+"]";
}

string makeStep(
    const string& phase, const string& sub,
    const string& formula, const string& expl,
    int ci,
    const vector<int>& used,
    const vector<int>& path,
    int val, bool hasVal,
    const vector<int>& snap)
{
    string r="{";
    r+="\"phase\":\""+phase+"\",";
    r+="\"subproblem\":\""+jesc(sub)+"\",";
    r+="\"formula\":\""+jesc(formula)+"\",";
    r+="\"explanation\":\""+jesc(expl)+"\",";
    if(ci>=0) r+="\"current_cell\":{\"i\":"+to_string(ci)+"},";
    else      r+="\"current_cell\":null,";
    r+="\"used_cells\":[";
    for(int k=0;k<(int)used.size();k++){
        if(k) r+=",";
        r+="{\"i\":"+to_string(used[k])+"}";
    }
    r+="],\"path_cells\":[";
    for(int k=0;k<(int)path.size();k++){
        if(k) r+=",";
        r+="{\"i\":"+to_string(path[k])+"}";
    }
    r+="],\"dp_state\":"+dp1d_int(snap)+",";
    r+="\"value\":"+(hasVal?to_string(val):"null");
    return r+"}";
}

int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n; cin>>n;
    vector<int> arr(n);
    for(int i=0;i<n;i++) cin>>arr[i];

    vector<int> dp(n,1);        // dp[i] = LIS length ending at index i
    vector<int> parent(n,-1);   // parent pointer for reconstruction

    vector<string> steps;

    // ─── [INIT] Base case ────────────────────────────
    steps.push_back(makeStep(
        "init",
        "Base case initialization",
        "dp[i] = 1  for all i",
        "Every element alone is a valid increasing subsequence of length 1.\n"
        "dp[i] = length of the longest increasing subsequence ending at index i.\n"
        "Base case: dp[i] = 1 for all i.",
        -1,{},{},0,false,dp
    ));

    // ─── [FILL] Bottom-up ────────────────────────────
    int maxLen=1, maxIdx=0;
    for(int i=1;i<n;i++){
        vector<int> usedIdx;
        string tried="";

        for(int j=0;j<i;j++){
            if(arr[j]<arr[i]){
                usedIdx.push_back(j);
                tried += "  j="+to_string(j)+" (arr["+to_string(j)+"]="+to_string(arr[j])+"<"+to_string(arr[i])+"): dp["+to_string(j)+"]+1="+to_string(dp[j]+1)+"\n";
                if(dp[j]+1 > dp[i]){
                    dp[i]     = dp[j]+1;
                    parent[i] = j;
                }
            }
        }

        if(dp[i]>maxLen){ maxLen=dp[i]; maxIdx=i; }

        string formula, expl, sub;
        if(usedIdx.empty()){
            formula = "dp["+to_string(i)+"] = 1  (no smaller element to the left)";
            expl    = "arr["+to_string(i)+"]="+to_string(arr[i])+": no element to the left is smaller.\n"
                      "dp["+to_string(i)+"] = 1 (standalone element).\n"
                      "This element starts its own increasing subsequence.";
        } else {
            formula = "dp["+to_string(i)+"] = max(dp[j]+1 for j<"+to_string(i)+" where arr[j]<"+to_string(arr[i])+") = "+to_string(dp[i]);
            expl    = "arr["+to_string(i)+"]="+to_string(arr[i])+". Check all j where arr[j] < "+to_string(arr[i])+":\n";
            expl   += tried;
            expl   += "Best predecessor: j="+to_string(parent[i])+", dp["+to_string(i)+"] = "+to_string(dp[i])+".";
        }
        sub = "LIS ending at index "+to_string(i)+" (value "+to_string(arr[i])+")";
        steps.push_back(makeStep("fill",sub,formula,expl,i,usedIdx,{},dp[i],true,dp));
    }

    // ─── [RECON] Follow parent[] pointers ────────────
    vector<int> lisIndices;
    {
        int cur=maxIdx;
        while(cur!=-1){ lisIndices.push_back(cur); cur=parent[cur]; }
        reverse(lisIndices.begin(),lisIndices.end());
    }

    string reconExpl = "LIS length = "+to_string(maxLen)+" (ends at index "+to_string(maxIdx)+").\n";
    reconExpl += "Follow parent[] backward:\n";
    for(int k=(int)lisIndices.size()-1;k>=0;k--)
        reconExpl += "  index "+to_string(lisIndices[k])+" → value "+to_string(arr[lisIndices[k]])+"\n";
    reconExpl += "LIS = [";
    for(int k=0;k<(int)lisIndices.size();k++){ if(k) reconExpl+=","; reconExpl+=to_string(arr[lisIndices[k]]); }
    reconExpl+="]";

    steps.push_back(makeStep(
        "reconstruct",
        "Follow parent[] to recover the LIS elements",
        "LIS = ["+[&]{string s; for(int k=0;k<(int)lisIndices.size();k++){if(k)s+=",";s+=to_string(arr[lisIndices[k]]);} return s;}()+"]",
        reconExpl,
        -1,{},lisIndices,maxLen,true,dp
    ));

    // ─── Output JSON ──────────────────────────────────
    cout<<"{";
    cout<<"\"problem_type\":\"lis\",";
    cout<<"\"table_type\":\"1d\",";
    cout<<"\"answer\":"<<maxLen<<",";
    cout<<"\"reconstruction\":[";
    for(int k=0;k<(int)lisIndices.size();k++){ if(k) cout<<","; cout<<arr[lisIndices[k]]; }
    cout<<"],";
    cout<<"\"complexity\":{\"time\":\"O(n\\u00b2)\",\"space\":\"O(n)\"},";
    cout<<"\"arr_values\":[";
    for(int i=0;i<n;i++){ if(i) cout<<","; cout<<arr[i]; }
    cout<<"],";
    cout<<"\"steps\":[";
    for(int i=0;i<(int)steps.size();i++){ if(i) cout<<","; cout<<steps[i]; }
    cout<<"]}";

    return 0;
}