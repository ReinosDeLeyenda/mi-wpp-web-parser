window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_1001", {
  opcode: "OP_1001",
  guessedName: "SMSG_TAXI_NODE_STATUS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Known", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_TAXI_NODE_STATUS [1001 / 0x03E9] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
