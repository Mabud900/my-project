// ═══════════════════════════════════════════════════════
//  Word Break
//  Input  (stdin): str  n  w1 w2 ... wn
//  Output (stdout): JSON with full DP step trace
// ═══════════════════════════════════════════════════════
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <unordered_set>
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

// Boolean dp_state for word break
string dp1d_bool(const vector<bool>& dp){
    string r="[";
    for(int i=0;i<(int)dp.size();i++){
        if(i) r+=",";
        r+=(dp[i]?"true":"false");
    }
    return r+"]";
}

string makeStep(
    const string& phase, const string& sub,
    const string& formula, const string& expl,
    int ci,
    const vector<int>& used,
    const vector<int>& path,
    bool val, bool hasVal,
    const vector<bool>& snap)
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
    r+="],\"dp_state\":"+dp1d_bool(snap)+",";
    if(hasVal) r+=string("\"value\":"+(val?string("true"):string("false")));
    else       r+="\"value\":null";
    return r+"}";
}

int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s; cin>>s;
    int nw; cin>>nw;
    unordered_set<string> dictSet;
    vector<string> dictList;
    for(int i=0;i<nw;i++){
        string w; cin>>w;
        dictSet.insert(w);
        dictList.push_back(w);
    }

    int n=(int)s.size();
    vector<bool> dp(n+1,false);
    vector<int>  from(n+1,-1);   // from[i] = j means s[j..i-1] is a valid word
    dp[0]=true;

    vector<string> steps;

    // ─── [INIT] Base case ────────────────────────────
    steps.push_back(makeStep(
        "init",
        "Base case initialization",
        "dp[0] = true;  dp[i] = false  for i > 0",
        "dp[i] = true means s[0..i-1] can be segmented into dictionary words.\n"
        "dp[0] = true: the empty prefix is always valid (base case).\n"
        "All other states start as false — not yet proven reachable.",
        -1,{},{},false,false,dp
    ));

    // ─── [FILL] Bottom-up ────────────────────────────
    for(int i=1;i<=n;i++){
        vector<int> usedIdx;
        string tried="";

        for(int j=0;j<i;j++){
            if(dp[j]){
                string word=s.substr(j,i-j);
                bool inDict=dictSet.count(word)>0;
                tried += "  j="+to_string(j)+": dp["+to_string(j)+"]=T, word=\""+word+"\" "+(inDict?"IN dict ✓":"not in dict ✗")+"\n";
                if(inDict){
                    usedIdx.push_back(j);
                    if(!dp[i]){
                        dp[i]=true;
                        from[i]=j;
                    }
                } else {
                    usedIdx.push_back(j);
                }
            }
        }

        string formula, expl, sub;
        if(dp[i]){
            formula = "dp["+to_string(i)+"] = true  (dp["+to_string(from[i])+"]=T AND \""+s.substr(from[i],i-from[i])+"\" \\u2208 dict)";
            expl    = "Checked all splits of s[0.."+to_string(i-1)+"]:\n"+tried+
                      "Found valid split at j="+to_string(from[i])+": \""+s.substr(0,from[i])+"\" + \""+s.substr(from[i],i-from[i])+"\".\n"
                      "dp["+to_string(i)+"] = true.";
            sub     = "Can \""+s.substr(0,i)+"\" be segmented? — YES";
        } else {
            formula = "dp["+to_string(i)+"] = false  (no valid split found)";
            expl    = "Checked all splits of s[0.."+to_string(i-1)+"]:\n"+
                      (tried.empty()?"  No dp[j]=true found.\n":tried)+
                      "No valid split found.\ndp["+to_string(i)+"] = false.";
            sub     = "Can \""+s.substr(0,i)+"\" be segmented? — NO";
        }
        steps.push_back(makeStep("fill",sub,formula,expl,i,usedIdx,{},dp[i],true,dp));
    }

    // ─── [RECON] Backtrack via from[] ────────────────
    vector<string> segments;
    if(dp[n]){
        int cur=n;
        while(cur>0){
            segments.push_back(s.substr(from[cur], cur-from[cur]));
            cur=from[cur];
        }
        reverse(segments.begin(),segments.end());
    }

    string reconExpl, reconFormula;
    if(dp[n]){
        reconExpl = "\""+s+"\" CAN be segmented.\nFollow from[] backward:\n";
        for(int k=0;k<(int)segments.size();k++)
            reconExpl += "  segment "+to_string(k+1)+": \""+segments[k]+"\"\n";
        reconExpl += "Result: ";
        for(int k=0;k<(int)segments.size();k++){ if(k) reconExpl+=" + "; reconExpl+="\""+segments[k]+"\""; }
        reconFormula = "\""+s+"\" = ";
        for(int k=0;k<(int)segments.size();k++){ if(k) reconFormula+=" + "; reconFormula+="\""+segments[k]+"\""; }
    } else {
        reconExpl    = "\""+s+"\" CANNOT be segmented using the given dictionary.\ndp["+to_string(n)+"] = false.";
        reconFormula = "No valid segmentation — false";
    }

    steps.push_back(makeStep(
        "reconstruct",
        "Backtrack via from[] to recover the word segmentation",
        reconFormula, reconExpl,
        -1,{},{},dp[n],true,dp
    ));

    // ─── Output JSON ──────────────────────────────────
    cout<<"{";
    cout<<"\"problem_type\":\"wordbreak\",";
    cout<<"\"table_type\":\"1d\",";
    cout<<"\"answer\":"<<(dp[n]?"true":"false")<<",";
    cout<<"\"reconstruction\":[";
    for(int k=0;k<(int)segments.size();k++){
        if(k) cout<<",";
        cout<<"\""<<jesc(segments[k])<<"\"";
    }
    cout<<"],";
    cout<<"\"complexity\":{\"time\":\"O(n\\u00b2)\",\"space\":\"O(n)\"},";
    cout<<"\"str_chars\":[";
    for(int i=0;i<n;i++){
        if(i) cout<<",";
        cout<<"\""<<s[i]<<"\"";
    }
    cout<<"],";
    cout<<"\"steps\":[";
    for(int i=0;i<(int)steps.size();i++){ if(i) cout<<","; cout<<steps[i]; }
    cout<<"]}";

    return 0;
}