window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_16528", {
  opcode: "OP_16528",
  guessedName: "SMSG_GMRESPONSE_STATUS_UPDATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Get survey", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_GMRESPONSE_STATUS_UPDATE [16528 / 0x4090] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
