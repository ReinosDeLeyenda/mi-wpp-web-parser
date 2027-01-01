window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_23299", {
  opcode: "OP_23299",
  guessedName: "SMSG_BATTLEFIELD_MGR_QUEUE_INVITE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Battle Id", ${readI32(bytes, off)}]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Warmup", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_BATTLEFIELD_MGR_QUEUE_INVITE [23299 / 0x5B03] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
