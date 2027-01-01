window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3288", {
  opcode: "OP_3288",
  guessedName: "SMSG_RESTRICTED_ACCOUNT_WARNING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Arg", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Type", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_RESTRICTED_ACCOUNT_WARNING [3288 / 0x0CD8] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
