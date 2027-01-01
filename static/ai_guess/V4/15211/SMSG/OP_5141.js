window.WPP_AI_GUESS.register("V4", "15211", "SMSG", "OP_5141", {
  opcode: "OP_5141",
  guessedName: "SMSG_BATTLEFIELD_MGR_EJECTED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Battle Id", ${readI32(bytes, off)}]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Reason", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Battle Status", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Relocated", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_BATTLEFIELD_MGR_EJECTED [5141 / 0x1415] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
