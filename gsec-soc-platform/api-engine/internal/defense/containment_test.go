package defense

import (
	"os"
	"strings"
	"testing"
)

func TestExecuteActiveDefense(t *testing.T) {
	// Clean up log file if exists
	_ = os.Remove(MockLogFile)
	defer os.Remove(MockLogFile)

	threatIP := "194.26.29.112"
	res, err := ExecuteActiveDefense(threatIP)
	if err != nil {
		t.Fatalf("ExecuteActiveDefense failed: %v", err)
	}

	// 1. Verify Wazuh Active Response rule reference
	if res.WazuhRule != WazuhActiveResponseRuleRef {
		t.Errorf("Expected WazuhRule '%s', got '%s'", WazuhActiveResponseRuleRef, res.WazuhRule)
	}
	if !strings.Contains(res.TerminalTrace, "Rule ID: WAZUH-AR-9102 (eBPF XDP Immediate Drop)") {
		t.Errorf("TerminalTrace missing Wazuh AR rule reference: %s", res.TerminalTrace)
	}

	// 2. Verify eBPF XDP Immediate Drop hook
	if !strings.Contains(res.TerminalTrace, "xdp_sec_drop") || !strings.Contains(res.TerminalTrace, "XDP_DROP") {
		t.Errorf("TerminalTrace missing eBPF XDP drop hook trace")
	}

	// 3. Verify iptables forward and input drop rules
	if !strings.Contains(res.TerminalTrace, "iptables -A FORWARD -s 194.26.29.112 -j DROP") {
		t.Errorf("TerminalTrace missing iptables FORWARD drop rule")
	}
	if !strings.Contains(res.TerminalTrace, "iptables -A INPUT -s 194.26.29.112 -j REJECT") {
		t.Errorf("TerminalTrace missing iptables INPUT reject rule")
	}
	if !strings.Contains(res.TerminalTrace, "RULE PERSISTED TO /etc/iptables/rules.v4") {
		t.Errorf("TerminalTrace missing rules persistence")
	}

	// 4. Verify Cilium L7 policy in trace
	if !strings.Contains(res.TerminalTrace, "[CILIUM-L7] Applied CiliumNetworkPolicy") {
		t.Errorf("TerminalTrace missing Cilium L7 policy enforcement line")
	}

	// 5. Verify Cilium NetworkPolicy descriptor generation in Summary
	if !strings.Contains(res.Summary, "Cilium NetworkPolicy descriptor") {
		t.Errorf("Summary missing Cilium descriptor generation notice: %s", res.Summary)
	}
	if !strings.Contains(res.Summary, "WAZUH-AR-9102") {
		t.Errorf("Summary missing Wazuh AR rule ID: %s", res.Summary)
	}

	// 6. Verify Cilium YAML Policy
	if !strings.Contains(res.CiliumPolicy, "kind: CiliumNetworkPolicy") {
		t.Errorf("CiliumPolicy missing kind: CiliumNetworkPolicy")
	}
	if !strings.Contains(res.CiliumPolicy, "194.26.29.112/32") {
		t.Errorf("CiliumPolicy missing threat CIDR")
	}
	if !strings.Contains(res.CiliumPolicy, "5432") || !strings.Contains(res.CiliumPolicy, "445") {
		t.Errorf("CiliumPolicy missing L7 ports 5432 / 445")
	}

	// 7. Verify mock log file audit persistence
	logBytes, err := os.ReadFile(MockLogFile)
	if err != nil {
		t.Fatalf("Could not read %s: %v", MockLogFile, err)
	}
	logStr := string(logBytes)
	if !strings.Contains(logStr, threatIP) {
		t.Errorf("Mock log missing threat IP %s", threatIP)
	}
	if !strings.Contains(logStr, WazuhActiveResponseRuleRef) {
		t.Errorf("Mock log missing Wazuh rule reference")
	}
}

func TestExecuteContainmentLegacyCompatibility(t *testing.T) {
	_ = os.Remove(MockLogFile)
	defer os.Remove(MockLogFile)

	threatIP := "10.0.4.15"
	trace, err := ExecuteContainment(threatIP)
	if err != nil {
		t.Fatalf("ExecuteContainment failed: %v", err)
	}

	if !strings.Contains(trace, "Rule ID: WAZUH-AR-9102 (eBPF XDP Immediate Drop)") {
		t.Errorf("Trace missing Wazuh AR rule: %s", trace)
	}
	if !strings.Contains(trace, "10.0.4.15") {
		t.Errorf("Trace missing threat IP: %s", trace)
	}
}

func TestGenerateCiliumNetworkPolicy(t *testing.T) {
	yaml := GenerateCiliumNetworkPolicy("194.26.29.112")
	expectedSubstrings := []string{
		"apiVersion: cilium.io/v2",
		"kind: CiliumNetworkPolicy",
		"name: cnp-isolate-194-26-29-112",
		"ingressDeny:",
		"fromCIDR:",
		"194.26.29.112/32",
		"port: \"5432\"",
		"port: \"445\"",
		"l7proto: \"pgsql\"",
		"egressDeny:",
		"toCIDR:",
	}
	for _, sub := range expectedSubstrings {
		if !strings.Contains(yaml, sub) {
			t.Errorf("GenerateCiliumNetworkPolicy missing '%s'", sub)
		}
	}
}

func TestDefaultThreatIPFallback(t *testing.T) {
	res, err := ExecuteActiveDefense("")
	if err != nil {
		t.Fatalf("ExecuteActiveDefense with empty IP failed: %v", err)
	}
	if !strings.Contains(res.TerminalTrace, "194.26.29.112") {
		t.Errorf("Expected fallback to 194.26.29.112, got: %s", res.TerminalTrace)
	}
}
