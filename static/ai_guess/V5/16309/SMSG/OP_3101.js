window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3101", {
  opcode: "OP_3101",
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
      title: "SMSG_BATTLEFIELD_MGR_QUEUE_INVITE [3101 / 0x0C1D] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
