window.WPP_AI_GUESS.register("V4", "13914", "SMSG", "OP_34878", {
  opcode: "OP_34878",
  guessedName: "SMSG_CRITERIA_DELETED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["ID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CRITERIA_DELETED [34878 / 0x883E] (V4 / Build 13914 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
