import argparse
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

import capstone
import pefile

def load_wpp_opcodes(cs_path: Path) -> dict[int, tuple[str, str]]:
    txt = cs_path.read_text(encoding="utf-8", errors="ignore")
    out: dict[int, tuple[str, str]] = {}
    cur = ""
    for line in txt.splitlines():
        if "ClientOpcodes" in line and "=" in line:
            cur = "CMSG"
        elif "ServerOpcodes" in line and "=" in line:
            cur = "SMSG"
        elif "MiscOpcodes" in line and "=" in line:
            cur = "MISC"
        if cur in ("CMSG", "SMSG"):
            m = re.search(r"\{Opcode\.([A-Z0-9_]+)\s*,\s*0x([0-9A-Fa-f]+)\}", line)
            if m:
                out[int(m.group(2), 16)] = (cur, m.group(1))
    return out

class WowBinaryAnalyzer:
    def __init__(self, exe_path: Path):
        self.exe_path = exe_path
        self.pe = pefile.PE(str(exe_path), fast_load=False)
        self.is_64 = self.pe.FILE_HEADER.Machine == 0x8664
        self.image_base = self.pe.OPTIONAL_HEADER.ImageBase

        self.text_sec = None
        self.rdata_secs = []
        for s in self.pe.sections:
            name = s.Name.rstrip(b"\x00").decode("latin1")
            if name == ".text":
                self.text_sec = s
            elif name in (".rdata", ".data"):
                self.rdata_secs.append(s)

        if not self.text_sec:
            raise RuntimeError(f"No .text section found in {exe_path}")

        self.text_va = self.image_base + self.text_sec.VirtualAddress
        self.text_data = self.text_sec.get_data()
        self.text_end = self.text_va + len(self.text_data)

        mode = capstone.CS_MODE_64 if self.is_64 else capstone.CS_MODE_32
        self.cs = capstone.Cs(capstone.CS_ARCH_X86, mode)
        self.cs.detail = True
        self.strings = self._extract_strings()

    def _extract_strings(self) -> dict[int, str]:
        strs: dict[int, str] = {}
        for s in self.rdata_secs:
            base = self.image_base + s.VirtualAddress
            blob = s.get_data()
            for m in re.finditer(b"[\x20-\x7e]{5,80}\x00", blob):
                strs[base + m.start()] = m.group(0)[:-1].decode("latin1")
        return strs

    def is_code_va(self, va: int) -> bool:
        return self.text_va <= va < self.text_end

    def extract_registrations(self) -> dict[int, int]:
        """
        Scans .text for x64 JAM serializer prologues:
          BA <op16> 00 00   (mov edx, opcode)
          ... (mov/lea rcx, ...)
          E8 <rel32>        (call CDataStore::PutUInt16)
        by regex-scanning raw machine code so padding/jump tables in .text never halt disassembly.
        """
        regs: dict[int, int] = {}
        call_counts = Counter()
        candidates = []

        if self.is_64:
            # BA <lo> <hi> 00 00  followed within 0..10 bytes by E8 <rel32>
            pat = re.compile(b"\xBA([\x01-\xFF][\x00-\x7F])\x00\x00.{0,10}?\xE8(.{4})", re.DOTALL)
            for m in pat.finditer(self.text_data):
                idx = m.start()
                op_val = int.from_bytes(m.group(1), "little")
                va = self.text_va + idx
                insns = list(self.cs.disasm(self.text_data[idx : idx + 24], va))
                if len(insns) < 2:
                    continue
                if insns[0].mnemonic != "mov" or insns[0].op_str != f"edx, {hex(op_val)}":
                    continue
                call_ins = next((ins for ins in insns[1:5] if ins.mnemonic == "call"), None)
                if not call_ins or call_ins.operands[0].type != capstone.x86.X86_OP_IMM:
                    continue
                target = call_ins.operands[0].imm
                if not self.is_code_va(target):
                    continue
                has_rcx = any(
                    ins.mnemonic in ("mov", "lea") and len(ins.operands) == 2
                    and ins.operands[0].type == capstone.x86.X86_OP_REG
                    and ins.reg_name(ins.operands[0].reg) == "rcx"
                    for ins in insns[1:4]
                )
                if not has_rcx:
                    continue
                call_counts[target] += 1
                body_va = call_ins.address + call_ins.size
                candidates.append((target, op_val, body_va))

        if not call_counts:
            return regs

        top_helpers = {t for t, cnt in call_counts.most_common(4) if cnt >= 30}
        for target, opcode_val, fn_va in candidates:
            if target in top_helpers and opcode_val not in regs:
                regs[opcode_val] = fn_va
        return regs

        top_helpers = {t for t, cnt in call_counts.most_common(3) if cnt >= 15}
        for target, opcode_val, fn_va in candidates:
            if target in top_helpers and opcode_val not in regs:
                regs[opcode_val] = fn_va
        return regs
    def extract_smsg_handlers(self) -> dict[int, int]:
        """
        Scans .text for x64 member calls SetMessageHandler(rcx=this, edx=opcode, r8=handler_va):
          BA <op16> 00 00        (mov edx, opcode)
          4C 8D 05 <rel32>       (lea r8, [rip + disp])
          ...
          E8 <rel32>             (call SetMessageHandler)
        """
        regs: dict[int, int] = {}
        if not self.is_64:
            return regs

        call_counts = Counter()
        candidates = []

        pat = re.compile(b"\xBA([\x01-\xFF][\x00-\x7F])\x00\x00.{0,18}?\x4C\x8D\x05(.{4})", re.DOTALL)
        for m in pat.finditer(self.text_data):
            idx = m.start()
            op_val = int.from_bytes(m.group(1), "little")
            va = self.text_va + idx
            insns = list(self.cs.disasm(self.text_data[idx : idx + 36], va))
            if len(insns) < 3:
                continue
            if insns[0].mnemonic != "mov" or insns[0].op_str != f"edx, {hex(op_val)}":
                continue

            fn_va = None
            call_target = None
            for ins in insns[1:7]:
                if ins.mnemonic == "lea" and len(ins.operands) == 2:
                    if ins.operands[0].type == capstone.x86.X86_OP_REG and ins.reg_name(ins.operands[0].reg) == "r8":
                        mem = ins.operands[1].mem
                        if ins.operands[1].type == capstone.x86.X86_OP_MEM and ins.reg_name(mem.base) == "rip":
                            cand_va = ins.address + ins.size + mem.disp
                            if self.is_code_va(cand_va):
                                fn_va = cand_va
                elif ins.mnemonic == "call" and ins.operands[0].type == capstone.x86.X86_OP_IMM:
                    if fn_va is not None and self.is_code_va(ins.operands[0].imm):
                        call_target = ins.operands[0].imm
                        break

            if fn_va is not None and call_target is not None:
                call_counts[call_target] += 1
                candidates.append((call_target, op_val, fn_va))

        top_helpers = {t for t, cnt in call_counts.most_common(4) if cnt >= 20}
        for target, op_val, fn_va in candidates:
            if target in top_helpers and op_val not in regs:
                regs[op_val] = fn_va
        return regs

        call_counts = Counter()
        candidates = []

        # Match mov ecx, imm16 (B9 xx xx 00 00) followed within 16 bytes by lea rdx, [rip+disp] (48 8D 15)
        pat = re.compile(b"\xB9([\x01-\xFF][\x00-\x7F])\x00\x00.{0,16}?\x48\x8D\x15(.{4})", re.DOTALL)
        for m in pat.finditer(self.text_data):
            idx = m.start()
            op_val = int.from_bytes(m.group(1), "little")
            va = self.text_va + idx
            insns = list(self.cs.disasm(self.text_data[idx : idx + 32], va))
            if len(insns) < 3:
                continue
            if insns[0].mnemonic != "mov" or insns[0].op_str != f"ecx, {hex(op_val)}":
                continue

            fn_va = None
            call_target = None
            for ins in insns[1:6]:
                if ins.mnemonic == "lea" and len(ins.operands) == 2:
                    if ins.operands[0].type == capstone.x86.X86_OP_REG and ins.reg_name(ins.operands[0].reg) == "rdx":
                        mem = ins.operands[1].mem
                        if ins.operands[1].type == capstone.x86.X86_OP_MEM and ins.reg_name(mem.base) == "rip":
                            cand_va = ins.address + ins.size + mem.disp
                            if self.is_code_va(cand_va):
                                fn_va = cand_va
                elif ins.mnemonic == "call" and ins.operands[0].type == capstone.x86.X86_OP_IMM:
                    if fn_va is not None and self.is_code_va(ins.operands[0].imm):
                        call_target = ins.operands[0].imm
                        break

            if fn_va is not None and call_target is not None:
                call_counts[call_target] += 1
                candidates.append((call_target, op_val, fn_va))

        top_helpers = {t for t, cnt in call_counts.most_common(4) if cnt >= 20}
        for target, op_val, fn_va in candidates:
            if target in top_helpers and op_val not in regs:
                regs[op_val] = fn_va
        return regs

    def handler_signature(self, fn_va: int, max_insns: int = 120) -> tuple[str, list[str]]:
        off = fn_va - self.text_va
        if off < 0 or off >= len(self.text_data):
            return "", []
        chunk = self.text_data[off : off + max_insns * 8]
        tokens = []
        ref_strings = []
        count = 0

        for ins in self.cs.disasm(chunk, fn_va):
            count += 1
            mnem = ins.mnemonic
            if mnem in ("nop", "int3"):
                continue
            op_parts = []
            for op in ins.operands:
                if op.type == capstone.x86.X86_OP_REG:
                    rname = ins.reg_name(op.reg)
                    if rname in ("rsp", "rbp", "esp", "ebp"):
                        op_parts.append(rname)
                    elif rname.startswith("xmm"):
                        op_parts.append("XMM")
                    else:
                        op_parts.append("REG")
                elif op.type == capstone.x86.X86_OP_IMM:
                    imm = op.imm
                    if imm in self.strings:
                        ref_strings.append(self.strings[imm])
                        op_parts.append(f"STR:{self.strings[imm]}")
                    elif self.is_code_va(imm):
                        op_parts.append("CALL_FN")
                    elif 0 <= imm <= 0x10000:
                        op_parts.append(f"IMM:{imm}")
                    else:
                        op_parts.append("IMM_BIG")
                elif op.type == capstone.x86.X86_OP_MEM:
                    mem = op.mem
                    base_r = ins.reg_name(mem.base) if mem.base else ""
                    if base_r == "rip":
                        va = ins.address + ins.size + mem.disp
                        if va in self.strings:
                            ref_strings.append(self.strings[va])
                            op_parts.append(f"STR:{self.strings[va]}")
                        else:
                            op_parts.append("RIP_MEM")
                    elif base_r in ("ebp", "esp", "rbp", "rsp"):
                        op_parts.append(f"[{base_r}+DISP]")
                    else:
                        op_parts.append(f"[REG+{mem.disp}]")
            tokens.append(f"{mnem} {','.join(op_parts)}")
            if mnem in ("ret", "retn") or count >= max_insns:
                break

        # Ignore tiny generic wrappers (< 6 instructions) so empty packets don't collide
        if len(tokens) < 6:
            return "", sorted(set(ref_strings))

        sig_hash = hashlib.sha256("\n".join(tokens).encode("utf-8")).hexdigest()
        return sig_hash, sorted(set(ref_strings))

def main():
    ap = argparse.ArgumentParser(description="Cross-build WoW opcode matcher using pefile + capstone")
    ap.add_argument("--ref-exe", required=True, help="Reference Wow.exe with known Opcodes.cs")
    ap.add_argument("--ref-opcodes", required=True, help="Reference WPP Opcodes.cs path")
    ap.add_argument("--target-exe", required=True, help="Target Wow.exe to identify opcodes for")
    ap.add_argument("--out-json", default="tools/matched_opcodes.json", help="Output JSON path")
    args = ap.parse_args()

    ref_opcodes = load_wpp_opcodes(Path(args.ref_opcodes))
    print(f"[1/4] Loaded {len(ref_opcodes)} known opcodes from {args.ref_opcodes}")

    print(f"[2/4] Disassembling reference binary: {args.ref_exe} ...")
    ref_bin = WowBinaryAnalyzer(Path(args.ref_exe))
    ref_regs = {**ref_bin.extract_registrations(), **ref_bin.extract_smsg_handlers()}
    print(f"      Found {len(ref_regs)} JAM serializers/handlers in reference binary")

    sig_to_op = defaultdict(list)
    str_to_op = defaultdict(list)
    for op_int, fn_va in ref_regs.items():
        if op_int not in ref_opcodes:
            continue
        direction, op_name = ref_opcodes[op_int]
        sig, strs = ref_bin.handler_signature(fn_va)
        if sig:
            sig_to_op[sig].append((direction, op_name))
        for s in strs:
            if len(s) >= 8:
                str_to_op[s].append((direction, op_name))

    print(f"[3/4] Disassembling target binary: {args.target_exe} ...")
    tgt_bin = WowBinaryAnalyzer(Path(args.target_exe))
    tgt_regs = {**tgt_bin.extract_registrations(), **tgt_bin.extract_smsg_handlers()}
    print(f"      Found {len(tgt_regs)} JAM serializers/handlers in target binary")

    tgt_sigs = {}
    tgt_sig_counts = Counter()
    for op_int, fn_va in tgt_regs.items():
        sig, strs = tgt_bin.handler_signature(fn_va)
        tgt_sigs[op_int] = (sig, strs)
        if sig:
            tgt_sig_counts[sig] += 1

    matched = []
    used_names = set()
    for op_int, (sig, strs) in sorted(tgt_sigs.items()):
        candidates = sig_to_op.get(sig, []) if (sig and tgt_sig_counts[sig] == 1) else []
        method = "CFG_SIG"
        if len(candidates) != 1:
            str_hits = Counter()
            for s in strs:
                if len(str_to_op.get(s, [])) == 1:
                    str_hits[str_to_op[s][0]] += 1
            if len(str_hits) == 1:
                candidates = [next(iter(str_hits.keys()))]
                method = "UNIQUE_STRING"

        if len(candidates) == 1:
            direction, op_name = candidates[0]
            if op_name in used_names:
                continue
            used_names.add(op_name)
            matched.append({
                "opcode_dec": op_int,
                "opcode_hex": f"0x{op_int:04X}",
                "direction": direction,
                "name": op_name,
                "method": method,
            })

    out_path = Path(args.out_json)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(matched, indent=2), encoding="utf-8")

    print(f"\n[4/4 DONE] Uniquely matched {len(matched)} opcodes -> {out_path}")
    for m in matched[:35]:
        print(f"  {{Opcode.{m['name']}, {m['opcode_hex']}}},  // {m['direction']} ({m['method']})")
    if len(matched) > 35:
        print(f"  ... and {len(matched) - 35} more in {out_path}")

if __name__ == "__main__":
    main()
