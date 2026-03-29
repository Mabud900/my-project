// ═══════════════════════════════════════════════════════
//  LCS — Longest Common Subsequence
//  Input  (stdin): two lines, s1 and s2
//  Output (stdout): JSON with full DP step trace
// ═══════════════════════════════════════════════════════
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
using namespace std;

// ─── JSON helpers ────────────────────────────────────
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

string dp2json(const vector<vector<int>>& dp){
    string r="[";
    for(int i=0;i<(int)dp.size();i++){
        if(i) r+=",";
        r+="[";
        for(int j=0;j<(int)dp[i].size();j++){
            if(j) r+=",";
            r+=to_string(dp[i][j]);
        }
        r+="]";
    }
    return r+"]";
}

// Build one step JSON object
string makeStep(
    const string& phase, const string& sub,
    const string& formula, const string& expl,
    int cr, int cc,
    const vector<pair<int,int>>& used,
    const vector<pair<int,int>>& path,
    int val, bool hasVal,
    const vector<vector<int>>& snap)
{
    string r="{";
    r+="\"phase\":\""+phase+"\",";
    r+="\"subproblem\":\""+jesc(sub)+"\",";
    r+="\"formula\":\""+jesc(formula)+"\",";
    r+="\"explanation\":\""+jesc(expl)+"\",";
    if(cr>=0) r+="\"current_cell\":{\"r\":"+to_string(cr)+",\"c\":"+to_string(cc)+"},";
    else      r+="\"current_cell\":null,";
    r+="\"used_cells\":[";
    for(int k=0;k<(int)used.size();k++){
        if(k) r+=",";
        r+="{\"r\":"+to_string(used[k].first)+",\"c\":"+to_string(used[k].second)+"}";
    }
    r+="],\"path_cells\":[";
    for(int k=0;k<(int)path.size();k++){
        if(k) r+=",";
        r+="{\"r\":"+to_string(path[k].first)+",\"c\":"+to_string(path[k].second)+"}";
    }
    r+="],\"dp_state\":"+dp2json(snap)+",";
    r+="\"value\":"+(hasVal?to_string(val):"null");
    return r+"}";
}

int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s1,s2;
    cin>>s1>>s2;

    int m=(int)s1.size(), n=(int)s2.size();
    vector<vector<int>> dp(m+1, vector<int>(n+1,0));

    vector<string> steps;

    // ─── [INIT] Base case ────────────────────────────
    steps.push_back(makeStep(
        "init",
        "Base case initialization",
        "dp[i][0]=0 for all i;  dp[0][j]=0 for all j",
        "Any string compared against an empty string shares no common subsequence.\n"
        "Row 0 and column 0 are all 0 — this is the base case.\n"
        "dp[i][j] will hold the LCS length of s1[0..i-1] and s2[0..j-1].",
        -1,-1,{},{},0,false,dp
    ));

    // ─── [FILL] Bottom-up tabulation ─────────────────
    for(int i=1;i<=m;i++){
        for(int j=1;j<=n;j++){
            vector<pair<int,int>> used;
            string formula, expl, sub;

            if(s1[i-1]==s2[j-1]){
                // Characters match → extend diagonal LCS
                dp[i][j] = dp[i-1][j-1]+1;
                used.push_back({i-1,j-1});

                formula = "dp["+to_string(i)+"]["+to_string(j)+"]"
                          " = dp["+to_string(i-1)+"]["+to_string(j-1)+"] + 1"
                          " = "+to_string(dp[i-1][j-1])+" + 1"
                          " = "+to_string(dp[i][j]);

                expl  = "Match: s1["+to_string(i-1)+"]='"+string(1,s1[i-1])+"'"
                        " == s2["+to_string(j-1)+"]='"+string(1,s2[j-1])+"'.\n"
                        "Extend the diagonal cell dp["+to_string(i-1)+"]["+to_string(j-1)+"]="+to_string(dp[i-1][j-1])+" by 1.\n"
                        "dp["+to_string(i)+"]["+to_string(j)+"] = "+to_string(dp[i][j])+".";

                sub   = "LCS(\""+s1.substr(0,i)+"\",\""+s2.substr(0,j)+"\") — Match '"+string(1,s1[i-1])+"'";
            } else {
                // No match → best of skipping either character
                dp[i][j] = max(dp[i-1][j], dp[i][j-1]);
                used.push_back({i-1,j});
                used.push_back({i,j-1});

                formula = "dp["+to_string(i)+"]["+to_string(j)+"]"
                          " = max(dp["+to_string(i-1)+"]["+to_string(j)+"],"
                          " dp["+to_string(i)+"]["+to_string(j-1)+"])"
                          " = max("+to_string(dp[i-1][j])+","+to_string(dp[i][j-1])+")"
                          " = "+to_string(dp[i][j]);

                expl  = "No match: s1["+to_string(i-1)+"]='"+string(1,s1[i-1])+"'"
                        " != s2["+to_string(j-1)+"]='"+string(1,s2[j-1])+"'.\n"
                        "Skip s1["+to_string(i-1)+"]: dp["+to_string(i-1)+"]["+to_string(j)+"]="+to_string(dp[i-1][j])+"."
                        "  Skip s2["+to_string(j-1)+"]: dp["+to_string(i)+"]["+to_string(j-1)+"]="+to_string(dp[i][j-1])+".\n"
                        "Take the max: dp["+to_string(i)+"]["+to_string(j)+"] = "+to_string(dp[i][j])+".";

                sub   = "LCS(\""+s1.substr(0,i)+"\",\""+s2.substr(0,j)+"\") — No Match";
            }
            steps.push_back(makeStep("fill",sub,formula,expl,i,j,used,{},dp[i][j],true,dp));
        }
    }

    // ─── [RECON] Backtrack to reconstruct the LCS ────
    string lcs_str="";
    vector<pair<int,int>> pathCells;
    {
        int pi=m, pj=n;
        while(pi>0 && pj>0){
            pathCells.push_back({pi,pj});
            if(s1[pi-1]==s2[pj-1]){
                lcs_str = string(1,s1[pi-1]) + lcs_str;
                pi--; pj--;
            } else if(dp[pi-1][pj] >= dp[pi][pj-1]){
                pi--;
            } else {
                pj--;
            }
        }
    }

    steps.push_back(makeStep(
        "reconstruct",
        "Backtrack from dp["+to_string(m)+"]["+to_string(n)+"] to recover the LCS",
        "if s1[i-1]==s2[j-1]: collect char, go (i-1,j-1); else: move to max(up,left)",
        "Start at dp["+to_string(m)+"]["+to_string(n)+"]="+to_string(dp[m][n])+".\n"
        "Follow each match decision backward through the table.\n"
        "Collected LCS = \""+lcs_str+"\", length = "+to_string(dp[m][n])+".",
        -1,-1,{},pathCells,dp[m][n],true,dp
    ));

    // ─── Output full JSON ─────────────────────────────
    cout << "{";
    cout << "\"problem_type\":\"lcs\",";
    cout << "\"table_type\":\"2d\",";
    cout << "\"answer\":" << dp[m][n] << ",";
    cout << "\"reconstruction\":\"" << jesc(lcs_str) << "\",";
    cout << "\"complexity\":{\"time\":\"O(m \\u00d7 n)\",\"space\":\"O(m \\u00d7 n)\"},";

    cout << "\"row_labels\":[\"\\u03b5\"";
    for(char c:s1) cout << ",\"" << c << "\"";
    cout << "],";

    cout << "\"col_labels\":[\"\\u03b5\"";
    for(char c:s2) cout << ",\"" << c << "\"";
    cout << "],";

    cout << "\"steps\":[";
    for(int i=0;i<(int)steps.size();i++){
        if(i) cout<<",";
        cout<<steps[i];
    }
    cout<<"]}";

    return 0;
}