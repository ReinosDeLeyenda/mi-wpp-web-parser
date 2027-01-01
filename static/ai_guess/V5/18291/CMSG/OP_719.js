window.WPP_AI_GUESS.register("V5", "18291", "CMSG", "OP_719", {
  opcode: "OP_719",
  guessedName: "CMSG_AUTOSTORE_BANK_ITEM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Bag", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_AUTOSTORE_BANK_ITEM [719 / 0x02CF] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
