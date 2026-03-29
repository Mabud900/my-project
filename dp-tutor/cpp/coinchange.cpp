// ═══════════════════════════════════════════════════════
//  Coin Change — Minimum coins to make target amount
//  Input  (stdin): n  c1 c2 ... cn  amount
//  Output (stdout): JSON with full DP step trace
// ═══════════════════════════════════════════════════════
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <climits>
using namespace std;

const int INF = 1e8;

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

// dp_state for coin change: numbers or "INF" (as JSON strings for display)
string dp1d_cc(const vector<int>& dp){
    string r="[";
    for(int i=0;i<(int)dp.size();i++){
        if(i) r+=",";
        if(dp[i]>=INF) r+="\"INF\"";
        else           r+="\""+to_string(dp[i])+"\"";
    }
    return r+"]";
}

string makeStep(
    const string& phase, const string& sub,
    const string& formula, const string& expl,
    int ci,                        // current index (-1 = none)
    const vector<int>& used,       // used cell indices
    const vector<int>& path,       // path cell indices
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
    r+="],\"dp_state\":"+dp1d_cc(snap)+",";
    r+="\"value\":"+(hasVal?to_string(val):"null");
    return r+"}";
}

int main(){
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n; cin>>n;
    vector<int> coins(n);
    for(int i=0;i<n;i++) cin>>coins[i];
    int amount; cin>>amount;

    vector<int> dp(amount+1, INF);
    vector<int> from(amount+1, -1);  // parent pointer for reconstruction
    vector<int> usedCoin(amount+1,-1);

    vector<string> steps;

    // ─── [INIT] Base case ────────────────────────────
    dp[0]=0;
    steps.push_back(makeStep(
        "init",
        "Base case initialization",
        "dp[0]=0;  dp[i]=INF for i > 0",
        "dp[0]=0: making amount 0 requires 0 coins.\n"
        "All other amounts start as INF (not yet reachable).\n"
        "dp[i] = minimum coins to make exactly amount i.",
        -1,{},{},0,false,dp
    ));

    // ─── [FILL] Bottom-up tabulation ─────────────────
    for(int i=1;i<=amount;i++){
        vector<int> usedIdx;
        string tried="";

        for(int c:coins){
            if(i>=c && dp[i-c]<INF){
                usedIdx.push_back(i-c);
                tried += "  coin "+to_string(c)+": dp["+to_string(i-c)+"]+1="+to_string(dp[i-c]+1)+"\n";
                if(dp[i-c]+1 < dp[i]){
                    dp[i]      = dp[i-c]+1;
                    from[i]    = i-c;
                    usedCoin[i]= c;
                }
            }
        }

        string formula, expl, sub;
        if(dp[i]>=INF){
            formula = "dp["+to_string(i)+"] = INF  (unreachable)";
            expl    = "Amount "+to_string(i)+" cannot be formed from coins [";
            for(int k=0;k<n;k++){ if(k) expl+=","; expl+=to_string(coins[k]); }
            expl   += "].\nNo valid previous state dp[i-c] is reachable.\ndp["+to_string(i)+"] stays INF.";
            sub     = "min coins for amount "+to_string(i)+" — Unreachable";
            steps.push_back(makeStep("fill",sub,formula,expl,i,usedIdx,{},0,false,dp));
        } else {
            formula = "dp["+to_string(i)+"] = min over valid coins c: (dp[i-c]+1) = "+to_string(dp[i])+"  (using coin "+to_string(usedCoin[i])+")";
            expl    = "Check all coins where i >= c and dp[i-c] < INF:\n";
            expl   += tried;
            expl   += "Best: use coin "+to_string(usedCoin[i])+" from dp["+to_string(from[i])+"]="+to_string(dp[i]-1)+"+1 = "+to_string(dp[i])+".";
            sub     = "min coins for amount "+to_string(i)+" = "+to_string(dp[i]);
            steps.push_back(makeStep("fill",sub,formula,expl,i,usedIdx,{},dp[i],true,dp));
        }
    }

    // ─── [RECON] Backtrack via from[] pointers ────────
    vector<int> pathCells, coinsUsed;
    int answer = (dp[amount]>=INF) ? -1 : dp[amount];

    if(answer>=0){
        int cur=amount;
        while(cur>0){
            pathCells.push_back(cur);
            coinsUsed.push_back(usedCoin[cur]);
            cur=from[cur];
        }
        pathCells.push_back(0);
    }

    string reconExpl, reconFormula;
    if(answer<0){
        reconExpl   = "Amount "+to_string(amount)+" is unreachable.\nAnswer = -1.";
        reconFormula= "No solution → -1";
    } else {
        reconExpl   = "Follow from[] pointers: "+to_string(amount);
        for(int k=0;k<(int)coinsUsed.size();k++)
            reconExpl += " ←(coin "+to_string(coinsUsed[k])+") "+to_string(from[pathCells[k]]+0);
        reconExpl  += ".\nCoins used: [";
        for(int k=0;k<(int)coinsUsed.size();k++){ if(k) reconExpl+=","; reconExpl+=to_string(coinsUsed[k]); }
        reconExpl  += "].\nTotal coins = "+to_string(answer)+".";
        reconFormula= "min coins = "+to_string(answer);
    }

    steps.push_back(makeStep(
        "reconstruct",
        "Backtrack via from[] to recover the chosen coins",
        reconFormula, reconExpl,
        -1,{},pathCells,answer,answer>=0,dp
    ));

    // ─── Output JSON ──────────────────────────────────
    cout<<"{";
    cout<<"\"problem_type\":\"coinchange\",";
    cout<<"\"table_type\":\"1d\",";
    cout<<"\"answer\":"<<answer<<",";
    // reconstruction: array of coins used
    cout<<"\"reconstruction\":[";
    for(int k=0;k<(int)coinsUsed.size();k++){ if(k) cout<<","; cout<<coinsUsed[k]; }
    cout<<"],";
    cout<<"\"complexity\":{\"time\":\"O(amount \\u00d7 |coins|)\",\"space\":\"O(amount)\"},";
    cout<<"\"steps\":[";
    for(int i=0;i<(int)steps.size();i++){ if(i) cout<<","; cout<<steps[i]; }
    cout<<"]}";

    return 0;
}